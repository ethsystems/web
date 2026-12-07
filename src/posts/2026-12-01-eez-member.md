---
layout: post
title: "Confidential Interbank Settlement in the Ethereum Economic Zone"
description: "Two confidential bank ledgers, each under its own regulator, settle an FX trade in one Ethereum transaction through the Ethereum Economic Zone."
date: 2026-12-01 12:00:00 +0100
author: "Aaryamann"
image: ../assets/posts/2026-12-01-eez-member/hero.png
published: false
tags:
  - eez
  - interbank
  - intraday-credit
  - payment-versus-payment
  - zero-knowledge
  - proof-of-concept
map_refs:
  - private-repo
  - pattern-regulatory-disclosure-keys-proofs
---

On Ethereum, a payment and the asset it pays for can settle in one transaction, because the payment and the asset are on one ledger. Banks that tokenize cash and collateral mostly do it on ledgers of their own, each under its own regulator. A trade between two such ledgers needs a bridge or a settlement agent between them. The [Ethereum Economic Zone](https://ethcc.io/archives/rollups-broke-ethereum-but-we-can-fix-it-introducing-the-eez) (EEZ) is built so that contracts on different rollups and on Ethereum call each other and settle atomically in one Ethereum block, with no bridge in between.

The starting point is that banks already hold tokenized cash and collateral on separate confidential ledgers. Each ledger can process its own payments, but a trade spanning two ledgers needs a way to make both payments conditional on each other.

This matters when a bank has usable liquidity on one ledger and an obligation on another. The bank needs to exchange that liquidity without exposing its trade details or risking delivery of one currency before receiving the other.

A bank that borrows EUR for a few hours and repays it from another currency needs the two legs of its FX trade to settle together. Bank A, for example, borrows EUR 10,000,000 from Bank B for four hours against tokenized T-bills, to meet a EUR payment. Later that day GBP arrives for Bank A on a GBP ledger with a different regulator. Bank A sells the GBP to Bank C for the EUR it needs to repay. A bank that pays its leg of that trade first can lose the full amount if the other leg fails. On a public ledger, other banks would also see Bank A's intraday borrowing and its counterparties. Lenders could then price against Bank A's funding needs.

In our reference design, that FX trade [settled across two confidential ledgers](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#cross-zone-extension) in one Ethereum transaction. Our example uses two confidential ledgers, one for EUR and one for GBP, with several banks participating in each. Each ledger records the banks' cash and collateral without running an Ethereum Virtual Machine (EVM). The two ledgers register as [rollups](https://ethereum.org/en/developers/docs/scaling/#rollups) in EEZ, whose contracts on Ethereum keep each rollup's state root and update it when a proof of the new state verifies. Each ledger joined with [two contracts](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#5-interfaces) and one proof per batch.

For a bank, the capability demonstrated here is payment-versus-payment settlement between separately governed confidential ledgers. The banks can exchange balances already held on those ledgers without withdrawing the tokens to public Ethereum. Both ledger updates take effect together, while the banks' identities and trade terms remain private. A potential application is same-day FX that funds an intraday obligation.

Our [DIY Validium](/writeups/diy-validium-private-logic-on-public-rails/) post built a private ledger with the [design behind ZKsync's Prividium](/approaches/approach-white-label-deployment/): an institution keeps its ledger private and proves its state to Ethereum. Each ledger built this way is an island. Moving funds from one to another takes a public withdrawal and a public deposit, which links the two on Ethereum. Our reference design connected two of them through EEZ. Each of its ledgers is a [validium](https://ethereum.org/en/developers/docs/scaling/validium/) of that kind, and the FX trade settled across the two with no tokens leaving either ledger. The ledgers joined EEZ with [its contracts](https://github.com/eez-association/eez-core-protocol/tree/143d87e62cade98bfc122d612638dcaaf1c85633) unchanged, so other private ledgers that prove their state could join the same way.

The banks take on new third-party risk in return, mainly on whoever controls upgrades to EEZ. That party can [replace the EEZ contracts](https://github.com/eez-association/eez-core-protocol/blob/143d87e62cade98bfc122d612638dcaaf1c85633/docs/EEZ_WALKTHROUGH.md#10-trust-authority-and-upgrades), which accept each ledger's updates and trigger the payouts of the banks' tokens. Each EEZ deployment chooses that party and any delay on its upgrades. A timelock on upgrades, like the [two-day timelock](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#610-halt-resume-and-adapter-change) on each ledger's choice of proof adapter, would give the banks time to react before a change takes effect. Legal finality is the other open point for the banks' lawyers. Neither ledger is a designated system under settlement finality law, such as the EU's [Settlement Finality Directive](https://eur-lex.europa.eu/eli/dir/1998/26/oj).

We ran the reference design end to end with real proofs. The [specification and code](https://github.com/ethsystems/pocs/tree/master/pocs/private-repo/eez-member) are public, and our map describes the [private repo](/use-cases/private-repo/) use case behind it.

## The ledger and its parties

On each ledger, the banks [prove their own payments](https://dev.risczero.com/api/zkvm/), and the other parties in [Figure 1](#figure-1) batch and oversee them. In Bank A's [draw](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#65-draw), Bank B proves a leg that pays EUR 10,000,000 to Bank A, and Bank A proves a leg that [pledges its T-bills](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#411-credit-line) to Bank B as collateral. The two legs form a match. A sequencer puts the match in a [batch](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#62-batching) and sends one proof for the whole batch to EEZ.

<a id="figure-1"></a>![The EUR ledger off Ethereum: Banks A, B and C each prove their own legs and send them to a sequencer, which proves each batch. Asset agents for EUR and the T-bills, a committee of the regulator, a nominee of the banks and an independent party, and a price source work beside them. Below the EEZ line on Ethereum, EEZ holds an entry for the EUR ledger and one for the GBP ledger. One batch proof per post crosses to EEZ. The banks deposit and withdraw tokens there. EEZ upgrade control and the token issuer are shaded, as parties the banks depend on.](../assets/posts/2026-12-01-eez-member/system.svg)
*Figure 1: The parties of the EUR ledger, and its entry in EEZ. Shaded boxes are parties the banks depend on.*

The draw works as a pledge. Bank A's T-bills stay locked until Bank A pays back the loan. At 2.50% for four hours, on the 360-day basis that EUR money markets use, the repayment is EUR 10,000,116, [fixed at the draw](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#411-credit-line). If Bank A has not repaid by the four-hour deadline, Bank B [claims the T-bills](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#66-repay-and-claim) after a 30-minute grace period, with no action or key from Bank A.

Bank A's EUR is held as a note on the ledger, a claim on the EUR tokens that the ledger's [policy contract](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#54-policy-contract) holds in one omnibus balance on Ethereum. Banks bring tokens onto the ledger by [depositing](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#64-shield) them into that contract, and take them off by [withdrawing](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#67-transfer-and-unshield) against their notes. The token's issuer [can freeze](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#35-outside-the-model) the omnibus balance. Withdrawals of the token then stop while its notes keep moving on the ledger, and the banks holding those notes bear the loss.

Each leg follows a rule, and the leg's proof shows that it does. Bank A's draw follows the credit line, which is built into the ledger along with plain transfers. Other rules are small programs that the asset agent for an asset can turn on, such as one that limits legs to set hours. [Rules](#rules) covers them.

## The EEZ interface

A ledger joins EEZ through two contracts that its builders deploy on Ethereum: the [policy contract](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#54-policy-contract) and a [proof adapter](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#55-proof-adapter). EEZ calls three functions on the policy contract and one on the adapter, and each post also calls `withdraw` on the policy contract to record the batch's withdrawals. These five functions make up the ledger's interface with EEZ.

```solidity
// Policy contract
// EEZ calls this once, when it registers the ledger.
function rollupContractRegistered(uint64 rollupId, address registrant) external;
// Accepts the current proof adapter and returns a fixed constant.
function checkProofSystemsAndGetVkeys(address[] calldata proofSystems)
    external view returns (bytes32[] memory vkeys);
// EEZ passes the batch time as blockNumber. Returns the batch time, the total
// time halted and commitments to the inbox entries the batch has to apply.
function getCustomData(uint64 blockNumber) external view returns (bytes memory);
// Each post calls this from the ledger's proxy to record the batch's withdrawals.
function withdraw(bytes calldata records, uint64 last) external;

// Proof adapter
// Checks a batch proof against the batch program's key and the hash of its public inputs.
function verify(bytes calldata proof, bytes32 publicInputsHash) external view returns (bool);
```

Bank A's draw reaches Ethereum as one root update. The sequencer posts the batch proof to EEZ while referencing the proof adapter. The policy contract accepts the adapter when it is the current one, and the adapter checks the proof. In the same transaction, EEZ replaces the EUR ledger's root with the root after the batch.

To limit censorship by the sequencer, a bank can settle a payment that the sequencer refuses to include. It [submits the payment](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#69-forced-inclusion) to the ledger's contract on Ethereum, and after a set delay the sequencer's next batch has to include it. When the sequencer stops posting batches, the bank posts one itself, as our demo shows with the sequencer stopped. To do either, the bank needs the ledger's latest records, which stay off Ethereum with the sequencer and the committee. In rollup terms that makes the ledger a validium, and each bank relies on one of those parties for the records.

The reference design's EEZ posts [carry no calls](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#414-ethereum-binding) from contracts on Ethereum or on other rollups yet. Such a call into a confidential ledger is possible, as long as the call and its result reveal only what the parties agree to, since EEZ writes both into [an entry on Ethereum](https://github.com/eez-association/eez-core-protocol/blob/143d87e62cade98bfc122d612638dcaaf1c85633/docs/EEZ_WALKTHROUGH.md) that anyone can decode. That leaves a question for Bank A's FX trade: how a payment on the EUR ledger and one on the GBP ledger settle together.

## Settlement across two ledgers

Bank A's FX trade with Bank C settles on both ledgers at once, in [one EEZ post](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#cross-zone-extension) that carries a batch from each ([Figure 2](#figure-2)). EEZ checks the two batch proofs and updates both ledgers in the same transaction. If either proof fails, the transaction reverts and neither ledger changes. The two ledgers share no joint settlement contract and no sequencer, and Bank A's GBP still reaches Bank C only together with Bank C's EUR. Neither bank carries principal risk on the trade.

<a id="figure-2"></a>![Bank A's FX trade as one EEZ post. The EUR ledger leg, in which Bank C pays EUR to Bank A, and the GBP ledger leg, in which Bank A pays GBP to Bank C, share one match ID. Each goes into its ledger's batch, proved by that ledger's sequencer. Inside one EEZ post, each ledger's proof adapter checks its batch proof, and one execution entry carries both root updates and both withdraw calls. If both proofs verify, both roots move in one transaction. If either fails, the post reverts and both roots stay.](../assets/posts/2026-12-01-eez-member/joint-post.svg)
*Figure 2: Bank A's FX trade in one EEZ post.*

The two ledgers run separately. Each is its own deployment of the design, with its own committee, asset agents and choice of proof adapter. In our example the GBP ledger has a different regulator from the EUR ledger, and the settlement works the same way when one regulator oversees both. Banks A and C take part in both.

The banks could get the same result for this trade from a contract built for their two ledgers, one that checks both proofs and updates both ledgers. The two options differ once a third party joins the trade. An EEZ transaction can [include calls](https://github.com/eez-association/eez-core-protocol/blob/143d87e62cade98bfc122d612638dcaaf1c85633/docs/EEZ_WALKTHROUGH.md#5-what-an-execution-entry-contains) to contracts on Ethereum and on other rollups, so a third leg, such as a token payment on Ethereum, could settle together with the two ledgers. It is future work in the reference design: each batch proof [fixes the calls in its post](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#414-ethereum-binding), so a third leg needs new proof statements.

Banks looking at privacy on Ethereum usually compare shielded pools and privacy L2s, two of the families in [our guide to choosing privacy technology](/writeups/choosing-privacy-technology-on-ethereum/). [Table 1](#table-1) sets our ledgers beside them for Bank A's trade.

<a id="table-1"></a>
<div class="table-sticky">

| | Our ledgers in EEZ | Shielded pool | Privacy L2 |
|---|---|---|---|
| **Business fit** | | | |
| *A trade with a separate ledger* | Settles in one Ethereum transaction | Settles with contracts on Ethereum | Goes through a bridge |
| **Regulation and compliance** | | | |
| *Who opens payments for the supervisor* | Two of three committee parties, under a grant | The bank | The bank |
| *Freezing one bank's holding* | The asset agent suspends that holder | Needs a design for it | Needs a design for it |
| *Third parties the bank adds* | Sequencer, committee, asset agents and EEZ upgrade control | Relayer | Sequencer and bridge |
| *Main risk* | A change to EEZ's contracts | A bug in the proof system or contract. A small pool leaks through timing. | Bridge hack |
| **Performance and cost** | | | |
| *Cost per payment* | Low, plus fees to move money on and off | High | Low, plus fees to move money on and off |
| *If a third party goes offline* | Payments on one ledger can go through Ethereum. Trades across ledgers wait | Payments lose privacy | Payments stop |

</div>

*Table 1: Our ledgers beside the usual designs of a shielded pool and a privacy L2, in the rows where they differ.*

The reference design has limits that bear on Bank A's trade. Each ledger is [built to settle with one partner ledger](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#cross-zone-extension). A new proof adapter can widen that to a third ledger, after [committee approval and the two-day timelock](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#610-halt-resume-and-adapter-change). Banks A and C depend on the GBP ledger's committee for the EUR side of the trade, and the other way round, since a halt on either ledger stops it. A trade across ledgers has no route through Ethereum if the sequencer leaves it out. An EVM rollup also needs a new policy contract, since the ledger reads its batch time from [a field EEZ shares](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#414-ethereum-binding) with every rollup in a post.

Banks already have established ways to obtain intraday credit and settle FX. The relevant question is when connecting confidential tokenized ledgers would improve a particular flow. [CLS](https://www.cls-group.com/products/settlement/clssettlement/) settles FX trades payment versus payment in 18 currencies, EUR and GBP among them, in [one settlement cycle each morning](https://www.cls-group.com/media/lnocyvna/cls_fna_report_reimagining_-sameday_fx_mar2025.pdf), Central European Time. Eurosystem central banks [grant intraday credit](https://eur-lex.europa.eu/eli/guideline/2022/912/oj) to eligible banks against eligible collateral, and the Bank of England [provides intraday liquidity](https://www.bankofengland.co.uk/-/media/boe/files/payments/rtgs-and-chaps-2022-pfmi-self-assessment.pdf) in sterling against high-quality collateral.

Either ledger's sequencer can post the joint transaction, and each sequencer signs its own ledger's batch, so the one that posts [decides only when the trade lands](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#cross-zone-extension). A post that never arrives changes nothing on either ledger, and each ledger carries on from where it was.

Consensys [launched Sovereign Network Interoperability](https://consensys.com/blog/consensys-introduces-sovereign-network-interoperability-a-technology-stack-for-connecting-financial-networks) (SNI) at Devcon 8, as a product that routes and coordinates transactions across ledgers that separate institutions run. Each asset stays on its own ledger, and the ledgers exchange proofs. Consensys [plans to add EEZ](https://consensys.com/interoperability) to the protocols SNI supports, next to its own Cross Ledger Interoperability Protocol. With that support, a bank could hand the coordination of a trade like Bank A's to SNI, which our reference design leaves to the two sequencers.

## Rules

The reference design is not limited to the credit line and plain transfers. A bank's policy can be written as a rule, a [small Rust program](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#writing-a-rule), and each leg under it carries a proof that the rule held. The asset agent for an asset admits a rule with [one update to the ledger's registry](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#46-registry), with no change to the ledger's contracts or its proof adapter. Rules also combine: one rule can call another rule's check, and the combined program is admitted as a new rule. Bank A's trade with Bank C ran under the [swap rule](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/rules/swap/src/lib.rs), which lists the two payments of the trade and requires each leg to make its own.

A rule reads what the leg spends and creates, the time of an [earlier batch that the leg anchors to](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#412-time), any withdrawal, and terms that the leg sets for it, and answers yes or no. A rule adds conditions to a payment, and the ledger's own checks [still apply under it](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#48-legs). The leg's own proof checks the rule's proof inside the zkVM, so the sequencer and Ethereum [cannot tell which rule a leg ran](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#32-privacy-objectives). The window rule accepts a leg when its anchor's time falls between two times given in its terms:

```rust
// rules/window/src/lib.rs, simplified
pub fn holds(input: &RuleInput, _private: &[u8]) -> bool {
    let (not_before, not_after) = window(input.body());
    (not_before..=not_after).contains(&input.batch_time())
}
```

The asset agent decides which rules each asset's payments may use, including the built-in transfer and credit line. A EUR asset agent that wants EUR transfers limited to set hours turns the window rule on and plain transfers off. The change [applies to legs anchored at or after the batch that records it](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#46-registry), so a leg proven earlier can still settle under the old setting. Repays and claims of loans already drawn [ignore rule changes](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#35-outside-the-model), so Bank A can still repay.

## Timing and cost

Bank A's FX trade carries no principal risk, because Bank A delivers GBP only in the post that also gives it EUR. The risk that stays is timing. Bank C can hold back its proven leg until the leg's [validity window](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#412-time) closes, so Bank A may not learn until then whether its GBP will become the EUR it needs for the repay. Figure 3 shows the steps from proving to finality.

<a id="figure-3"></a>![Timeline of Bank A's FX trade, not to scale. Bank A and Bank C prove their legs, which fixes the terms. Each ledger's sequencer then proves its batch, and Ethereum includes the joint post in one block and later finalizes it. Below, the validity window of both legs runs from their anchor until it closes, and Bank C can hold back its proven leg until then.](../assets/posts/2026-12-01-eez-member/timing.svg)
*Figure 3: Bank A's FX trade from proving to finality. Shaded boxes are parties the banks depend on.*

The trade can also fail without any act of Bank C. The EUR or GBP asset agent can turn the swap rule off before the banks prove their legs. Bank A then still owes EUR 10,000,116 by the deadline, and EUR it already holds on the EUR ledger can pay it. Fresh EUR takes longer: a deposit [waits in the inbox for the forced-inclusion delay](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#413-inbox), and Bank A then has to [shield it](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#64-shield) before it can repay.

Each ledger pays Ethereum for one post per batch. The batch data stays off Ethereum, so a post costs about the same gas however many payments it settles. A joint post costs less than two separate posts. Off Ethereum, each bank proves its own legs, and each sequencer proves a batch [on a fixed schedule](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#32-privacy-objectives), whether or not the batch settles any payment.

*A post from one ledger used about 369,000 gas, and the joint post that settled Bank A's FX trade used 688,854.*

## Visibility

Ethereum sees that a trade across the two ledgers settled, and none of its terms. The joint post shows [how many such trades it carries and which ledger holds each trade's first leg](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#cross-zone-extension). The amounts, the banks, the rate and the tenor stay off Ethereum, and so do the payments inside each ledger. Ethereum does see [each deposit and each withdrawal](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#32-privacy-objectives), since those move public tokens in and out of the policy contract.

Off Ethereum, [each party sees what its role needs](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#32-privacy-objectives). Bank B sees the terms of Bank A's draw, and Bank C sees the terms of the FX trade. Other banks and the sequencer see neither. Each asset agent sees the notes of its own asset. One committee party alone sees no payment.

The asset agent of a loan's cash asset can [likely work out the loan's rate and tenor](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#32-privacy-objectives), from the principal, the repayment and when each moved.

The regulator reads a bank's payments for the days named in [a grant](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#415-disclosure) ([Figure 4](#figure-4)). Each bank splits the key for each day's payments among the three committee parties, so no one party can open a day alone. A second committee party approves the regulator's grant and, after each named day, sends the share the regulator lacks.

<a id="figure-4"></a>![Selective disclosure for Bank A. Bank A draws three seeds. The regulator holds seeds 2 and 3, the members' nominee holds seeds 1 and 3, and the independent party holds seeds 1 and 2. Under a grant for Bank A and named days, the regulator signs the grant, a second party approves it, and after each named day that party sends the share the regulator lacks. The regulator then holds that day's key and opens Bank A's legs for the named days.](../assets/posts/2026-12-01-eez-member/disclosure.svg)
*Figure 4: Selective disclosure of Bank A's payments for named days. Shaded boxes are parties the banks depend on.*

## Trust model

Bank A takes on risk from the six parties in [Table 2](#table-2).

<a id="table-2"></a>
<div class="table-sticky">

| Party | Risk |
|---|---|
| Whoever controls upgrades to EEZ | Changes the ledger's root and pays out false withdrawals |
| Two of the three committee parties | Halt the ledger, read any bank's payments for any day, or, after the [adapter timelock](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#610-halt-resume-and-adapter-change), install a proof adapter that changes the ledger's root and pays out false withdrawals |
| EUR or T-bill asset agent | Suspends Bank A, moves its notes of that asset other than a loan note, or turns a rule off |
| EUR token issuer | Freezes EUR withdrawals, and holders of EUR notes bear the loss |
| Price source | Signs a false T-bill price that a draw accepts |
| Sequencer | Leaves Bank A's payments out, and Bank A settles on its own ledger [through the inbox](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#69-forced-inclusion) |

</div>

*Table 2: Third-party risks for Bank A.*

A halt has no time limit. If the sequencer withholds batch data from two committee parties, they halt the ledger, and it [stays halted until two parties that hold the data resume it](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#610-halt-resume-and-adapter-change). Replacing the sequencer takes a new proof adapter, and the adapter timelock does not run during a halt. The deadline of Bank A's loan stops counting once the halt lands. The halt lands at least five minutes after the post whose data is missing, and if the deadline passes in that time, Bank B [claims the T-bills after the resume](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#35-outside-the-model).

By the ledger's rules, Bank B claims the T-bills without Bank A's key. Under most interbank repo, the [GMRA](https://www.icmagroup.org/market-practice-and-regulatory-policy/repo-and-collateral-markets/legal-documentation/global-master-repurchase-agreement-gmra/) transfers title to the collateral at the start, so the lender already owns it. Bank A's draw is a pledge instead, and whether a court upholds Bank B's claim depends on the law that governs the T-bills. The EUR note raises a similar question, since a tokenized deposit and a stablecoin give its holder different claims on the issuer.

## Post-quantum path

The reference design's hashes, symmetric ciphers and STARK proofs are [not known to be vulnerable to quantum computers](/domains/post-quantum/). Its elliptic-curve cryptography is, and [NIST's transition guidance](https://csrc.nist.gov/pubs/ir/8547/final) moves away from it. Inside the proof programs, that means the signature checks and the key exchange, which a rebuilt proof program can replace with [ML-DSA](https://csrc.nist.gov/pubs/fips/204/final) and [ML-KEM](https://csrc.nist.gov/pubs/fips/203/final). The Groth16 wrap of each batch proof and inbox leg proof is [vulnerable for the same reason](https://dev.risczero.com/api/security-model), and a new proof adapter can verify a post-quantum proof, such as a STARK, in its place. Outside the proof programs, the ledger relies on Ethereum transactions signed with wallet keys: the sequencer's batch posts, the banks' deposits and inbox payments, and the committee's approvals, including the one that installs a new proof adapter. Those keys can move to post-quantum signatures through [account abstraction](/patterns/pattern-native-account-abstraction/).

Post-quantum keys protect the payments made after the switch. Earlier payments stay encrypted under elliptic-curve keys. Any party that keeps their data could read them if those keys are broken, by a classical attack on the curve or by a quantum computer. The switch itself is a new ledger, since the policy contract fixes the size of each payment's data. The banks join the new ledger by enrolling again and moving their notes across.

## Next steps

A bank can evaluate the design against a flow where counterparties already hold tokenized assets on separate ledgers and agree the trade terms before proving their payments. The evaluation should identify the current settlement route, its timing and funding requirements, and the operational steps needed to complete the trade.

Running that flow through [the demo](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/README.md#running) would test whether coordinated settlement across the two ledgers offers a practical benefit. The prototype demonstrates the settlement mechanism. A bank-specific evaluation would establish the business case. Table 2 goes to the bank's risk team, and the legal points go to its lawyers. A treasury that funds a repay from an FX trade can keep enough EUR on the ledger to repay until the trade settles. A rollup team that wants to join EEZ without an EVM can start from [the two contracts](https://github.com/ethsystems/pocs/blob/master/pocs/private-repo/eez-member/SPEC.md#5-interfaces) each ledger supplies.
