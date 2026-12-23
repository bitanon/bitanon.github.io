---
title: Introducing Cipherglass
description: A free, open-source scanner that finds the cryptography in your code and shows what a quantum computer could break.
date: 2027-01-05
draft: true
---

[Cipherglass](/cipherglass/) lists the cryptography in a codebase, puts the urgent uses first and says what to move to. It is one program that runs offline, so your source code stays on your computer.

## Why now

A large enough quantum computer would break RSA, Diffie-Hellman and elliptic curves. Nobody knows when one will exist, but two things don't wait for it:

- **Recorded data.** Traffic captured today can be stored, and decrypted once such a computer exists. Data that must stay private for many years needs a new key exchange first.
- **Official dates.** Since 1 January 2027, [new purchases for US national security systems](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF) must follow CNSA 2.0, the NSA's post-quantum suite, unless noted otherwise. For US federal agencies, [NIST](https://csrc.nist.gov/pubs/ir/8547/final) deprecates RSA and elliptic curves after 2030 and disallows them after 2035.

The replacements are standards already. The first step is to know where you use the old algorithms.

## What it does

Run it on a folder:

```sh
cipherglass scan path/to/project -o report.html
```

It reads code in 15 languages, server settings, certificates, keys and dependencies. Each use gets a priority:

- **Do first:** key exchange and encryption that can be recorded today and decrypted later, and keys that are too short even now.
- **Plan:** signatures that could be forged later, and ciphers that are weak today.
- **Review:** weak hashes, and algorithms chosen at run time.

The report also shows until when NIST, the NSA or the Australian government allow each algorithm. It comes as a web page, SARIF for code scanning, or a CycloneDX bill of materials.

## We ran it on our own code first

The first scan of the [Toolbox](/toolbox/) found 3 uses of cryptography. That was wrong: the Toolbox is built on cryptography, and Cipherglass knew too little about Dart. With new rules for the common Dart packages, it finds 74.

None of them is in "Do first", and 11 need work. Those are old algorithms such as MD5 and Blowfish, which the Toolbox offers on purpose. We accepted them in a baseline file, and the check on each pull request now fails only when a change adds a new one.

## What it can't do

Cipherglass reads source code and doesn't run it. It can miss cryptography inside compiled libraries, in packages it doesn't know, or behind your own wrappers. Treat the report as a starting list, not as proof that nothing else is there.

## Try it

[Download it](https://github.com/bitanon/cipherglass#-download) for Linux, macOS or Windows, or add the [GitHub Action](https://github.com/bitanon/cipherglass#-check-every-pull-request) to a repository. It is free under the BSD-3-Clause license.

If it misses something or gets something wrong, [open an issue](https://github.com/bitanon/cipherglass/issues). A few lines of code that show the case are the most useful report.
