import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "@/models/User";
import dbConnect from "@/lib/dbConnect";

export async function POST(req: NextRequest) {
  await dbConnect();

  const { identifier, password } = await req.json();

  if (!identifier || !password) {
    return NextResponse.json(
      { error: "Identifier and password are required." },
      { status: 400 }
    );
  }

  // ID can be: email OR telephone OR nin
  const user = await User.findOne({
    $or: [{ email: identifier }, { telephone: identifier }, { nin: identifier }],
  });

  if (!user) {
    return NextResponse.json({ error: "Invalid login credentials." }, { status: 400 });
  }

  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    return NextResponse.json({ error: "Invalid login credentials." }, { status: 400 });
  }

  const token = jwt.sign(
    {
      id: user._id,
      role: user.role,
      vaultId: user.vaultId
    },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" }
  );

  // Set token in HttpOnly cookie
  const response = NextResponse.json({
    message: "Login successful.",
    user: {
      _id: user._id,
      email: user.email,
      telephone: user.telephone,
      nin: user.nin,
      vaultId: user.vaultId,
      role: user.role,
      organizationId: user.organizationId,
    },
  });

  response.cookies.set({
    name: "token",
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
