"use client";

import React, { useState, useRef } from "react";

type VerificationResult = {
	verdict: "real" | "likely_real" | "likely_fake" | "fake";
	confidence: number; // 0-100
	heuristicScore: number; // 0-1
	externalScore?: number; // 0-1
	fingerprint?: string;
	notes?: string[];
};

async function sha256Hex(buffer: ArrayBuffer) {
	const hash = await crypto.subtle.digest("SHA-256", buffer);
	const hex = Array.from(new Uint8Array(hash))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
	return hex;
}

async function fileToArrayBuffer(file: File) {
	return await file.arrayBuffer();
}

async function extractTextFromFile(file: File): Promise<string> {
	// Simple client-side extraction for plain text files. For images/PDFs
	// you'd normally call an OCR endpoint. We'll provide a placeholder
	// external API call below (commented) — replace with a real OCR/AI
	// provider as needed.
	if (file.type.startsWith("text/")) {
		return await file.text();
	}

	// For non-text, return a short placeholder and rely on heuristics
	// and external API if configured.
	return `<<binary:${file.name}:${file.size} bytes>>`;
}

function computeHeuristicScore(text: string, file?: File) {
	// Returns 0..1 where higher means more likely genuine
	const notes: string[] = [];
	let score = 0.5; // start neutral

	if (!text || text.length < 50) {
		notes.push("Very little readable content");
		score -= 0.25;
	}

	// suspicious keywords
	const suspicious = ["replica", "sample", "void", "forgery", "not valid", "cancelled"];
	const sCount = suspicious.reduce((acc, w) => acc + (text.toLowerCase().includes(w) ? 1 : 0), 0);
	if (sCount) {
		notes.push(`Found suspicious keywords: ${sCount}`);
		score -= 0.25 * sCount;
	}

	// presence of signature-like words increases confidence
	const signatureLike = ["signed by", "signature:", "authorized by", "seal"];
	const sigCount = signatureLike.reduce((acc, w) => acc + (text.toLowerCase().includes(w) ? 1 : 0), 0);
	if (sigCount) {
		notes.push("Signature-like phrases present");
		score += 0.15 * sigCount;
	}

	// dates: presence of plausible date patterns increases trust
	const datePattern = /\b(19|20)\d{2}\b/g;
	const dates = (text.match(datePattern) || []).length;
	if (dates >= 1) {
		notes.push(`Found ${dates} year-like tokens`);
		score += Math.min(0.1 * dates, 0.2);
	}

	// ID numbers: many alphanumeric IDs might indicate machine-generated or real metadata
	const idPattern = /\b[A-Z0-9]{6,}\b/g;
	const ids = (text.match(idPattern) || []).length;
	if (ids >= 2) {
		notes.push("Multiple ID-like tokens found");
		score += 0.05 * Math.min(ids, 4);
	}

	// file heuristics
	if (file) {
		if (file.size > 5 * 1024 * 1024) {
			notes.push("Large file size (>5MB) — likely high-quality scan");
			score += 0.05;
		}
		if (file.name.toLowerCase().includes("sample") || file.name.toLowerCase().includes("copy")) {
			notes.push("Filename suggests a sample/copy");
			score -= 0.2;
		}
	}

	// clamp
	score = Math.max(0, Math.min(1, score));
	return { score, notes };
}

function interpretCombinedScore(heuristic: number, external?: number) {
	const externalWeight = external == null ? 0 : 0.6;
	const heuristicWeight = 1 - externalWeight;
	const combined = heuristic * heuristicWeight + (external ?? 0.5) * externalWeight;

	const confidence = Math.round(combined * 100);
	let verdict: VerificationResult['verdict'] = "likely_fake";
	if (combined >= 0.85) verdict = "real";
	else if (combined >= 0.65) verdict = "likely_real";
	else if (combined >= 0.4) verdict = "likely_fake";
	else verdict = "fake";

	return { verdict, confidence, combined };
}

async function callExternalVerifierPlaceholder(file: File | null, text: string) {
	// Integrate the provided no-key endpoint: https://omegatech-api.dixonomega.tech/api/ai/Claude?text=
	// This endpoint is a simple GET that returns text (or JSON). We send a compact payload
	// containing filename and extracted text. The API's raw output is parsed heuristically
	// to produce a normalized score in 0..1.

	const shortText = (text || "").slice(0, 4000);
	const payload = `name:${file?.name ?? 'nop'}\n${shortText}`;
	const url = `https://omegatech-api.dixonomega.tech/api/ai/Claude?text=${encodeURIComponent(payload)}`;

	let raw: string = "";
	try {
		const res = await fetch(url);
		raw = await res.text();
	} catch (e) {
		return { score: undefined, details: { provider: 'omegatech', error: String(e) } };
	}

	// Try to parse JSON if possible, otherwise treat as text.
	let parsed: any = null;
	try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }

	function inferScoreFromString(s: string | null | undefined) {
		if (!s) return 0.5;
		const ls = s.toLowerCase();
		// strong indicators
		if (ls.includes('counterfeit') || ls.includes('forgery') || ls.includes('fake')) return 0.05;
		if (ls.includes('not authentic') || ls.includes('not genuine')) return 0.1;
		if (ls.includes('likely fake') || ls.includes('suspect')) return 0.2;
		if (ls.includes('likely real') || ls.includes('probably authentic')) return 0.7;
		if (ls.includes('real') || ls.includes('genuine') || ls.includes('authentic')) return 0.95;

		// try to extract a numeric probability or percentage
		const m = s.match(/([01]?\.?\d+|\d{1,3}(?:\.\d+)?)(?=%)?/);
		if (m) {
			let n = parseFloat(m[0]);
			if (isNaN(n)) return 0.5;
			if (n > 1) n = n / 100; // convert percentage
			return Math.max(0, Math.min(1, n));
		}
		return 0.5;
	}

	// Determine score
	let score: number | undefined = undefined;
	if (parsed) {
		if (typeof parsed.score === 'number') score = parsed.score;
		else if (parsed.output && typeof parsed.output === 'string') score = inferScoreFromString(parsed.output);
		else score = inferScoreFromString(JSON.stringify(parsed));
	} else {
		score = inferScoreFromString(raw);
	}

	// clamp
	if (typeof score === 'number') score = Math.max(0, Math.min(1, score));

	return { score, details: { provider: 'omegatech', raw } };
}

export default function VerifyBot() {
	const [file, setFile] = useState<File | null>(null);
	const [pasted, setPasted] = useState("");
	const [running, setRunning] = useState(false);
	const [result, setResult] = useState<VerificationResult | null>(null);
	const fileRef = useRef<HTMLInputElement | null>(null);

	async function handleVerify() {
		setRunning(true);
		setResult(null);

		try {
			const inputFile = file;
			const text = pasted && pasted.trim().length > 0 ? pasted : inputFile ? await extractTextFromFile(inputFile) : "";

			const fingerprint = inputFile ? await sha256Hex(await fileToArrayBuffer(inputFile)) : undefined;

			const heuristic = computeHeuristicScore(text, inputFile || undefined);

			// Call external verifier (placeholder)
			const ext = await callExternalVerifierPlaceholder(inputFile as File, text).catch(() => null);
			const externalScore = ext?.score;

			const combined = interpretCombinedScore(heuristic.score, externalScore);

			const notes: string[] = [...heuristic.notes];
			if (ext && ext.details) notes.push(`External provider: ${ext.details.provider || 'unknown'}`);

			setResult({
				verdict: combined.verdict,
				confidence: combined.confidence,
				heuristicScore: Math.round(heuristic.score * 100) / 100,
				externalScore: externalScore == null ? undefined : Math.round(externalScore * 100) / 100,
				fingerprint,
				notes,
			});
		} catch (err: any) {
			setResult({ verdict: "fake", confidence: 20, heuristicScore: 0, notes: [String(err.message || err)] });
		} finally {
			setRunning(false);
		}
	}

	function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
		const f = e.target.files && e.target.files[0];
		if (f) setFile(f);
	}

	function verdictLabel(r: VerificationResult) {
		switch (r.verdict) {
			case "real":
				return `Real — ${r.confidence}%`;
			case "likely_real":
				return `Likely Real — ${r.confidence}%`;
			case "likely_fake":
				return `Likely Fake — ${r.confidence}%`;
			case "fake":
				return `Fake — ${r.confidence}%`;
		}
	}

	return (
		<div style={{ maxWidth: 820, margin: "0 auto", padding: 16 }}>
			<h2>Verify Document (AI placeholder)</h2>
			<p style={{ marginTop: 0 }}>Upload or paste document text — external API call is a placeholder.</p>

			<div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
				<input ref={fileRef} type="file" onChange={handleFileChange} />
				<button onClick={() => fileRef.current?.click()}>Choose file</button>
				<div style={{ flex: 1 }}>
					{file ? (
						<div>
							<strong>Selected:</strong> {file.name} ({Math.round(file.size / 1024)} KB)
						</div>
					) : (
						<div style={{ color: "#666" }}>No file selected</div>
					)}
				</div>
			</div>

			<label style={{ display: "block", marginBottom: 8 }}>
				Or paste document text (overrides file text):
			</label>
			<textarea
				value={pasted}
				onChange={(e) => setPasted(e.target.value)}
				rows={8}
				style={{ width: "100%", marginBottom: 12 }}
				placeholder="Paste document text here..."
			/>

			<div style={{ display: "flex", gap: 8 }}>
				<button onClick={handleVerify} disabled={running}>
					{running ? "Verifying..." : "Verify Document"}
				</button>
				<button onClick={() => { setFile(null); setPasted(""); setResult(null); }}>
					Reset
				</button>
			</div>

			{result && (
				<div style={{ marginTop: 16, border: "1px solid #e2e8f0", padding: 12, borderRadius: 8 }}>
					<h3>Result: {verdictLabel(result)}</h3>
					<div style={{ fontSize: 13, color: "#333" }}>
						<div><strong>Heuristic score:</strong> {Math.round(result.heuristicScore * 100)}%</div>
						<div><strong>External score:</strong> {result.externalScore == null ? 'N/A' : `${Math.round(result.externalScore * 100)}%`}</div>
						<div><strong>Fingerprint:</strong> {result.fingerprint ?? 'N/A'}</div>
						{result.notes && result.notes.length > 0 && (
							<div style={{ marginTop: 8 }}>
								<strong>Notes:</strong>
								<ul>
									{result.notes.map((n, i) => <li key={i}>{n}</li>)}
								</ul>
							</div>
						)}
					</div>
				</div>
			)}
		</div>
	);
}

