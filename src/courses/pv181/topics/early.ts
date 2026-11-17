import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const early: Topic = {
  id: 'early',
  lecture: 5,
  tag: 'S1–8',
  examGroup: 'EARLY',
  title: 'Earlier seminars — quick map (for the final exam)',
  summary: md`A compact overview of seminars 1–8 (basic crypto in Python, RNG, ASN.1, asymmetric crypto and certificates, supply-chain attacks, standards and key lengths, biometrics). Not part of tomorrow's midterm, but the final exam covers all seminars — this page will be expanded later.`,
  sections: [
    {
      id: 'basic',
      title: 'S1 Basic symmetric crypto with a library (Python)',
      kind: 'summary',
      importance: 'context',
      body: md`Use a maintained library (pyca/cryptography: high-level *recipes* such as Fernet, low-level *hazmat* layer). Hash text and files, generate random keys, derive keys with HKDF (from high-entropy secrets) vs PBKDF (from passwords), encrypt with AES in ECB/CBC/GCM, check against test vectors, measure PBKDF cost. The same ideas reappear in C in seminars 9–10.`,
    },
    {
      id: 'rng',
      title: 'S2 Random number generators',
      kind: 'summary',
      importance: 'context',
      body: md`- **TRNG** (physical noise, non-deterministic, slow) vs **PRNG** (deterministic: \`state = Init(seed)\`, \`state = Trans(state)\`, \`out = Out(state)\`) vs **CSPRNG** (outputs reveal nothing about past/future outputs or the state).
- **LCG** \`s₍ₙ₊₁₎ = a·sₙ + b mod m\` (C \`rand()\`, Java \`java.util.Random\`): output = state, so the next value is computable; the step is linear, so previous states follow via the modular inverse of \`a\`. **Mersenne Twister** (Python \`random\`): state recoverable from 624 outputs. Never for keys.
- **Entropy** measures uncertainty: two random bytes = 16 bits; knowing \`A ⊕ B = 0\` leaves 8 bits.
- OS CSPRNG seeded from an entropy pool: \`getrandom()\`, \`/dev/urandom\`; Python \`secrets\` / \`os.urandom\`.`,
    },
    {
      id: 'asn1',
      title: 'S3 ASN.1, DER and key formats',
      kind: 'summary',
      importance: 'context',
      body: md`ASN.1 describes data structures; **DER** encodes them as **TLV** (tag, length, value): e.g. \`02\` INTEGER, \`03\` BIT STRING, \`04\` OCTET STRING, \`05\` NULL, \`06\` OID, \`30\` SEQUENCE. Lengths < 128 take one byte; longer lengths use \`0x80 | n\` followed by \`n\` length bytes. INTEGERs are big-endian two's complement, so a leading \`00\` is added when the top bit is set. **PEM** = Base64 of DER between \`-----BEGIN …-----\` lines. An RSA public key is \`SEQUENCE { modulus INTEGER, publicExponent INTEGER }\`, wrapped in SubjectPublicKeyInfo with the algorithm OID. Tools: \`openssl asn1parse\`, the \`asn1tools\` package; the seminar also rebuilt RSA and elliptic-curve arithmetic from scratch.`,
    },
    {
      id: 'asym',
      title: 'S4 Asymmetric crypto and certificates',
      kind: 'summary',
      importance: 'context',
      body: md`OpenSSL CLI: \`openssl genrsa\` / \`genpkey\`, extract the public key with \`openssl rsa -pubout\` / \`pkey -pubout\`, encrypt/decrypt/sign/verify with \`openssl pkeyutl\`, \`openssl dgst -sign\`. RSA encryption only works with the *recipient's* public key and only for short messages → hybrid encryption. **X.509 certificates** bind a public key to a subject, signed by an issuer; **CSR** (\`openssl req -new\`) asks a CA to sign; chains end at a trusted root; trust models (hierarchical PKI vs web of trust/PGP). Verify with \`openssl verify -CAfile\`.`,
    },
    {
      id: 'supply',
      title: 'S5 Supply-chain attacks',
      kind: 'summary',
      importance: 'context',
      body: md`Installing one tool means trusting its **transitive dependencies**, the package index, the build pipeline and maintainers. Lab: a CLI → library → retention-policy library, dependency ranges (\`>=1.0,<2\`) not pinned, so a malicious minor release is pulled in automatically. Defences: pin exact versions **with hashes** (lock files), review updates, use private/curated indexes carefully (dependency confusion with \`--extra-index-url\`), SBOMs, signed artifacts and reproducible builds, least privilege for install scripts.`,
    },
    {
      id: 'standards',
      title: 'S6 Standards and key lengths',
      kind: 'summary',
      importance: 'context',
      body: md`Standards bodies and documents: NIST SP 800-57 (key management, security strength), ETSI TS 119 312 (algorithms and parameters for e-signatures), PKCS#1 / RFC 8017 (RSA: OAEP, PSS), PKCS#3 (Diffie–Hellman), ISO stage codes (how a draft becomes a standard). **Security strength** comparisons (NIST): 112 bits ≈ 3-DES / RSA-2048 / P-224; **128 bits ≈ AES-128 / RSA-3072 / P-256 / SHA-256 collision**; 192 ≈ RSA-7680 / P-384; 256 ≈ AES-256 / RSA-15360 / P-521. Use ≥ 128-bit strength for new systems.`,
    },
    {
      id: 'bio',
      title: 'S8 Biometrics',
      kind: 'summary',
      importance: 'context',
      body: md`Biometric systems (face, fingerprint): enrolment, template, matching with a threshold; errors FAR/FMR (impostor accepted) vs FRR/FNMR (genuine rejected) trade off via the threshold (EER where equal). Detection quality depends on capture conditions (pose/tilt, resolution, lighting, occlusion). Biometrics are not secrets and cannot be revoked; liveness/presentation-attack detection matters.`,
    },
  ],
  flashcards: [
    { id: 'e-f1', front: md`Why is an LCG (C \`rand()\`) insecure?`, back: md`Output = state, so the next output is computable; the update is linear, so previous outputs follow too (inverse of a mod m).` },
    { id: 'e-f2', front: md`DER TLV tag bytes for INTEGER, OCTET STRING, NULL, OID, SEQUENCE?`, back: md`\`02\`, \`04\`, \`05\`, \`06\`, \`30\` (BIT STRING \`03\`).` },
    { id: 'e-f3', front: md`DER encoding of a length of 300 bytes?`, back: md`\`82 01 2C\` — long form: \`0x80 | 2\` then two length bytes.` },
    { id: 'e-f4', front: md`RSA modulus size for 128-bit security (NIST SP 800-57)?`, back: md`3072 bits (P-256 for ECC, AES-128 for symmetric).` },
    { id: 'e-f5', front: md`How does a CSR become a certificate?`, back: md`The CA verifies the request, then signs a certificate with the subject's public key and identity using the CA's private key.` },
    { id: 'e-f6', front: md`Main supply-chain defence for Python packages?`, back: md`Pin exact versions with hashes (lock file), review dependency updates, avoid mixing public and private indexes blindly.` },
  ],
  quiz: [
    {
      id: 'e-q1',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which generator is suitable for cryptographic keys?`,
      options: [md`\`getrandom()\` / \`os.urandom\``, md`C \`rand()\``, md`Python \`random.random()\``, md`Java \`java.util.Random\``],
      answer: 0,
      explanation: md`The others are LCG / Mersenne Twister — predictable.`,
    },
    {
      id: 'e-q2',
      type: 'numeric',
      difficulty: 2,
      prompt: md`Two independent uniformly random bytes A, B. You learn that \`A ⊕ B = 0\`. How many bits of entropy remain?`,
      answer: 8,
      tolerance: 0,
      explanation: md`B is determined by A: 2⁸ possibilities.`,
    },
    {
      id: 'e-q3',
      type: 'mcq',
      difficulty: 2,
      prompt: md`The DER INTEGER \`02 02 00 80\` encodes…`,
      options: ['128', '-128', '32768', '0'],
      answer: 0,
      explanation: md`Two content bytes 00 80; the leading 00 keeps the value positive (0x80 alone would be -128).`,
    },
  ],
};
