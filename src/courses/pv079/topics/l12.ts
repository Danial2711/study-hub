import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l12: Topic = {
  id: 'l12',
  lecture: 12,
  tag: 'L12',
  examGroup: 'HW',
  title: 'Cryptographic smartcards and secure elements',
  summary: md`Untrusted vs trusted vs trustworthy; what a secure element (SE) is and which problems it solves; types of cards; smartcard hardware and protections; contact vs contactless; usage modes (fixed ID, secure carrier, signing device, verification device, root of trust, computational device, accelerator) and how each is attacked; for whom an SE is trusted; TCB; performance; JavaCard development; FIDO2, hardware wallets, threshold signatures (Smart-ID, Myst).`,
  sections: [
    {
      id: 'trust',
      title: 'Untrusted, trusted, trustworthy',
      kind: 'definition',
      importance: 'must',
      body: md`- **Untrusted system:** explicitly **not** relied upon to enforce a policy, so we add our own protection (encrypt before storing in the cloud, sign before sending, end-to-end encryption). It cannot fail us, because we expect nothing from it.
- **Trusted system** (Orange Book): a system that is **relied upon** to enforce a security policy, so **its failure breaks the policy**. "Trusted" describes a dependency; it is not praise.
- **Trustworthy system:** one we have **good reasons** to trust: tested, scrutinised, certified, minimal interface, it follows good practice. Trustworthiness is subjective.

> Trusted ≠ trustworthy. Example: a bank card is **trusted** by you and by the bank (if it fails, money is lost). It is **trustworthy** to the extent that certification (CC EAL5+, FIPS 140) and a small interface justify that trust.

A **secure element** (narrow definition): a hardware and/or software element intended to **raise the security level** compared to the system without it (cheque → magnetic stripe → chip card; password → OTP token; phone → phone with a secure enclave).`,
    },
    {
      id: 'problems',
      title: 'What secure elements solve; card types and hardware',
      kind: 'concept',
      importance: 'must',
      body: md`**Problems addressed:** secure storage of keys; secrets protected **even under physical attack** (tamper resistance); a secure computational device (sign, authenticate); a **hardware root of trust** (boot checks); unspoofable logging; **policy enforcement** (PIN before signing, four-eyes); portable, embeddable, low power. A laptop or phone cannot provide physical tamper resistance, a minimal TCB or enforced policy against its own owner.

**Card types:** contactless "barcode" (fixed ID, RFID) → memory cards → memory with PIN logic → **cryptographic cards** (MIFARE DESFire) → **user-programmable cards** (JavaCard, .NET, MULTOS) → secure enclaves inside CPUs (ARM TrustZone, Intel SGX).

**Smartcard hardware:** 8–32-bit CPU at 5–50 MHz, EEPROM 32–200+ kB, RAM ≪ 10 kB, ROM, a **TRNG**, a **crypto coprocessor** (3DES, AES, RSA-2048, ECC). About 10 billion secure elements per year (mostly payment and telco).

**Protections:** tamper evidence, resistance and response; protection against **side channels** (timing, power, EM) and **fault injection**; periodic TRNG tests; approved algorithms; a **limited interface → small TCB**. Certified to FIPS 140-2 Level 4 or Common Criteria EAL5+/6+. But **designed and certified for security ≠ secure** (ROCA, EUCLEAK hit certified chips).

**Interfaces:** contact (ISO 7816: I/O, Vcc, GND, CLK, RST) vs **contactless** (ISO 14443, 13.56 MHz NFC, powered by the reader's field; the card answers by load modulation); hybrid (two chips) vs dual interface (one chip, both interfaces); card emulation in phones (embedded SE or host-based card emulation for Apple/Google Pay).

Much of the ecosystem is **proprietary** (layout, firmware, vendor APIs under NDA), and only the JavaCard API is open. Recent open designs include OpenTitan and TROPIC01.`,
    },
    {
      id: 'modes',
      title: 'Usage modes of secure elements and their attacks',
      kind: 'concept',
      importance: 'must',
      body: md`| mode | how it works | where the key is during use | attack |
|---|---|---|---|
| **fixed information carrier** | the chip sends a fixed ID, no secure channel | there is no secret | eavesdrop and **clone** |
| **secure carrier** | key stored on the card, **loaded into the PC** for use, then erased (fast, MB/s) | in PC memory | **malware on the PC steals the key** during use (protected only in transport) |
| **encryption / signing device** | the PC sends data, the card computes; the **key never leaves** | inside the SE | attack the SE itself, or wait until it is inserted and the PIN entered, then **misuse it** (sign attacker data); slow (kB/s) |
| **verification device** | e.g. a fingerprint or PIN checked inside the SE of a phone | inside the SE | redirect the calling application or fake the "OK" answer, so a **secure channel between components** is needed |
| **root of trust** (TPM) | measured or secure boot, sealed storage, **remote attestation** | inside | attacks on the measurement chain, TPM bus sniffing |
| **computational device** | the application **and** keys run on the SE (programmable, remote updates, own secure channels) | inside | attack the SE, the initial input, or the developer / supply chain |
| **crypto accelerator / HSM** | networked, fast (TLS offload, PIN service), custom firmware modules, expensive | inside | API attacks, insiders |

**For whom is the SE trusted? Who is the attacker?** Payment card: the issuing bank. SIM: the operator. Energy meter: the utility (the customer is the attacker). TPM: the user (BitLocker keys) or a remote verifier (attestation). Tachograph: the authorities (the driver is the attacker). Cloud KMS: the user, against the cloud operator, to some extent. TEE in set-top boxes: the content owner. HSM for TLS keys: the web admin.

**Trusted computing base (TCB):** all hardware, firmware and software critical for security; a bug inside it breaks the whole system. **Keep it small (KISS)**: a smaller attack surface is one reason why a simple smartcard can be more trustworthy than a complex smartphone (which therefore embeds an SE or secure enclave).`,
    },
    {
      id: 'perf',
      title: 'Performance and development',
      kind: 'concept',
      importance: 'context',
      body: md`**Performance:** a slow CPU (< 50 MHz), almost no parallelism, tiny RAM → **dedicated coprocessors** (RSA, ECC, AES), which are faster and more side-channel resistant. Typical times: milliseconds (RNG, symmetric, hash), tens of ms (data transfer), hundreds of ms (asymmetric operations), **seconds** (RSA key generation). Usability rule: an operation should finish within 1–1.5 s. Software-only algorithms on a card can be ~50× slower. The **JCAlgTest** project (CRoCS) measures algorithm support and performance on 100+ cards: many of the 360+ algorithm options are missing on real cards, and ~69 % of JavaCard API constants are unused in open-source applets.

**JavaCard development:** write an applet extending javacard.framework.Applet → compile to Java 1.3 class files → convert to CAP → upload and install with GlobalPlatformPro → talk to it with **APDUs** from the host (javax.smartcardio). Pains: a closed, NDA-heavy industry with little interest in small customers, proprietary APIs, supply-chain issues; what is open: the JavaCard API, the toolchain, certificates (with details omitted).`,
    },
    {
      id: 'examples',
      title: 'FIDO2, hardware wallets, threshold cryptography',
      kind: 'concept',
      importance: 'understand',
      body: md`**FIDO2 / WebAuthn** (U2F → FIDO2 → W3C WebAuthn): a hardware token holds per-site key pairs and signs a challenge that **includes the origin (URL)**, so it **mostly solves phishing**. Phones act as authenticators (passkeys, secure enclave); open hardware such as SoloKey exists.

**Cryptocurrency hardware wallets:** a "smartcard with a trusted display".
- **Trezor One:** cryptography on a general-purpose **STM32 MCU**; vulnerable to fault injection during PIN verification (~200 USD of equipment) and to side channels.
- **Ledger:** seed and signing inside a **secure element** + MCU + display; much harder to attack physically, but the **SE is proprietary**, so you must trust the vendor (bugs, backdoors, exfiltration).
- **Split trust:** an open wallet with **two SEs from different vendors**; the seed is split into shares on the MCU, SE1 and SE2, so no single vendor or supply chain can steal it. It reduces the trust needed but does not remove it.

**Threshold cryptography ($k$-of-$n$):** the key is split; signing or decryption needs $k$ parties, and **the whole key never exists in one place**. Advantage over multiple separate signatures: **one ordinary signature** that is compatible with existing verifiers.
- **Smart-ID** (Baltic banks, > 3M users, a qualified signature device under eIDAS): **2-of-2 RSA**: the phone holds a 3072-bit share and the provider holds a 3072-bit share; together they produce a standard **6144-bit RSA signature**. The provider alone cannot sign.
- **Myst:** 120 smartcards in 40 quorums of 3, robust against bugs and backdoors in single cards (300+ decryptions/s). JavaCard libraries: JCMathLib, JCFROST (threshold Schnorr), JC2pECDSA.`,
    },
  ],
  flashcards: [
    { id: 'l12-c1', front: 'Untrusted vs trusted vs trustworthy?', back: 'Untrusted: not relied upon, so we add our own protection. Trusted: relied upon to enforce a policy; its failure breaks the policy. Trustworthy: we have good reasons (testing, certification, small interface) to trust it. Trusted ≠ trustworthy.' },
    { id: 'l12-c2', front: 'Give an example of a system that is trusted but not necessarily trustworthy.', back: 'A proprietary secure element in a hardware wallet: you must rely on it (trusted), but you cannot verify it, and it may contain bugs or backdoors.' },
    { id: 'l12-c3', front: 'Problems secure elements address?', back: 'Secure key storage, protection under physical attack, secure computation (signing), hardware root of trust, unspoofable logging, policy enforcement (PIN before sign), portability and low power.' },
    { id: 'l12-c4', front: 'Typical smartcard hardware?', back: '8–32-bit CPU at 5–50 MHz, tens to hundreds of kB of EEPROM, a few kB of RAM, ROM, TRNG, crypto coprocessor (AES, RSA, ECC).' },
    { id: 'l12-c5', front: 'Secure carrier mode: weakness?', back: 'The key is loaded into the PC for use, so malware on the PC can steal it. It is protected only during transport and storage.' },
    { id: 'l12-c6', front: 'Signing-device mode: weakness?', back: 'The key never leaves the SE, but an attacker controlling the PC can ask it to sign or decrypt attacker-chosen data once the card is inserted and the PIN entered (misuse instead of theft). It is slow.' },
    { id: 'l12-c7', front: 'Verification-device mode (e.g. fingerprint in a phone SE): attack?', back: 'Redirect the calling application or forge the "match OK" response; a secure channel between the SE and the requesting component is required.' },
    { id: 'l12-c8', front: 'Fixed-information carrier (RFID ID): attack?', back: 'Eavesdrop the fixed identifier and clone the tag; there is no secret and no challenge–response.' },
    { id: 'l12-c9', front: 'For whom is the SE trusted in an energy meter, a SIM and a tachograph?', back: 'Meter: the utility company (the customer is the attacker). SIM: the phone operator. Tachograph: the compliance authority (the driver is the attacker).' },
    { id: 'l12-c10', front: 'What is the TCB and why keep it small?', back: 'The trusted computing base: all components critical for security; a vulnerability in it breaks the system. Smaller = smaller attack surface (KISS).' },
    { id: 'l12-c11', front: 'Typical smartcard operation times?', back: 'ms for RNG/symmetric/hash, tens of ms for data transfer, hundreds of ms for asymmetric operations, seconds for RSA key generation.' },
    { id: 'l12-c12', front: 'How does FIDO2/WebAuthn resist phishing?', back: 'The authenticator signs a challenge bound to the origin (URL) with a per-site key, so a signature for the phishing domain is useless for the real site.' },
    { id: 'l12-c13', front: 'Trezor One vs Ledger security model?', back: 'Trezor: crypto on a general MCU (open, but vulnerable to fault/PIN-bypass attacks). Ledger: seed in a certified secure element (physically robust, but proprietary, so you must trust the vendor).' },
    { id: 'l12-c14', front: 'Why use two secure elements from different vendors in a wallet?', back: 'The seed is split into shares (MCU, SE1, SE2), so a single vendor bug, backdoor or supply-chain compromise is not enough to steal it. Trust is split, not eliminated.' },
    { id: 'l12-c15', front: 'Smart-ID signature scheme?', back: '2-of-2 multiparty RSA: the phone and the provider each hold a 3072-bit share and jointly produce a standard 6144-bit RSA signature; neither can sign alone.' },
    { id: 'l12-c16', front: 'Advantage of threshold signatures over multiple separate signatures?', back: 'The result is one ordinary signature (compatible with existing verifiers), and the whole key never exists in one place.' },
    { id: 'l12-c17', front: 'Contact vs contactless smartcards?', back: 'Contact: ISO 7816 pins (I/O, Vcc, GND, CLK, RST). Contactless: ISO 14443, 13.56 MHz, powered by the reader field, answers by load modulation; several cards per reader possible.' },
  ],
  quiz: [
    { id: 'l12-q1', type: 'mcq', prompt: 'A system whose failure breaks your security policy is by definition…', options: ['untrusted', 'trusted', 'trustworthy', 'certified'], answer: 1, explanation: 'Orange Book definition. Trustworthiness is a separate question.' },
    { id: 'l12-q2', type: 'mcq', prompt: 'In which usage mode can malware on the host steal the private key itself (not just misuse it)?', options: ['signing device', 'secure carrier', 'computational device', 'root of trust'], answer: 1, explanation: 'The key is loaded into the host for use.' },
    { id: 'l12-q3', type: 'truefalse', prompt: 'A smartcard certified to CC EAL5+ is guaranteed to be secure.', answer: false, explanation: 'Designed and certified for security ≠ secure (ROCA, EUCLEAK).' },
    { id: 'l12-q4', type: 'mcq', prompt: 'Typical duration of RSA key-pair generation on a smartcard?', options: ['microseconds', 'milliseconds', 'hundreds of milliseconds', 'seconds'], answer: 3, explanation: 'Prime generation is slow on cards.' },
    { id: 'l12-q5', type: 'mcq', prompt: 'Smart-ID produces signatures of which size?', options: ['2048-bit RSA', '3072-bit RSA', '6144-bit RSA', '256-bit ECDSA'], answer: 2, explanation: 'Two 3072-bit shares combine into a 6144-bit RSA signature.' },
    { id: 'l12-q6', type: 'multi', prompt: 'Which statements about FIDO2 tokens are true?', options: ['they use per-site key pairs', 'the signed data is bound to the origin', 'they send the password to the server', 'phones can act as FIDO2 authenticators'], answer: [0, 1, 3], explanation: 'No passwords are sent; passkeys run on phones.' },
  ],
  notes: md`**Untrusted** (no reliance → own protection) · **Trusted** (relied upon; its failure breaks the policy) · **Trustworthy** (good reasons to trust: testing, certification, small interface). Trusted ≠ trustworthy.
**SE** raises security vs no SE. Solves: key storage, tamper resistance, secure computation, root of trust, logging, policy (PIN before sign), portability.
**Card types:** RFID ID → memory → memory + PIN → crypto (DESFire) → programmable (JavaCard) → TEE (TrustZone/SGX). **HW:** 8–32 bit, 5–50 MHz, EEPROM 32–200 kB, RAM < 10 kB, TRNG, coprocessor. ~10 billion/year. FIPS 140 L4 / CC EAL5+; tamper + SCA + fault protection; **certified ≠ secure**. Contact ISO 7816 vs contactless ISO 14443 (13.56 MHz, field-powered).
**Modes → attack:** fixed ID → clone · **secure carrier** (key into PC) → PC malware steals the key · **signing device** (key stays inside) → misuse after PIN · **verification device** → redirect/fake answer (secure channel!) · root of trust (TPM: measured boot, attestation) · **computational device** (code + keys on SE) → supply chain/developer · accelerator/HSM → API attacks.
**Trusted for:** bank (card), operator (SIM), utility (meter, customer = attacker), user/remote verifier (TPM), authorities (tachograph), user vs cloud (KMS). **TCB** small (KISS).
**Performance:** ms (sym/hash/RNG), 10s ms (I/O), 100s ms (asym), s (RSA keygen); ≤ 1–1.5 s usable. JCAlgTest. JavaCard: applet → CAP → GlobalPlatformPro → APDU.
**FIDO2/WebAuthn**: per-site keys, origin-bound → anti-phishing; passkeys. **Wallets:** Trezor (MCU, PIN bypass by faults) vs Ledger (proprietary SE, trust) vs 2 SEs from different vendors + seed shares. **Threshold** $k$-of-$n$: the key is never in one place, one standard signature. **Smart-ID** 2-of-2 RSA 3072 + 3072 → 6144-bit. Myst (120 cards, quorums of 3).`,
};
