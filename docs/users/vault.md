# Ledger Vault

[Ledger](ledger.md) · [Decision and trust boundary](../decisions/ADR-009-vault.md)

Vault prepares a single encrypted Ledger range and its signed checkpoint for time-limited, write-once storage. Keep the public key independently pinned. Never send a decryption key, a signing key or credentials with an archive. The browser does not upload data. Export its history and use the [local import workflow](ledger.md#move-a-local-editor-export-to-node) if you work in the editor.

For a disposable rehearsal, see the [isolated storage test and observed sizes](../decisions/ADR-009-vault.md#l-17--acceptance-evidence).

## Price an archive offline

Install `kern-ledger` locally for the commands below. With `kern-graph` 1.5.0 or later, substitute `npx kern ledger` for `npx kern-ledger`. In a source checkout use `node cli.mjs ledger`. In the standalone [Ledger repository](https://github.com/fabus961/kern-ledger), run `npm ci --ignore-scripts` first and use `node cli.mjs` for your working tree. First follow the Ledger guide to export `review.kledger`, sign its exact tip and verify the backup. Set the Unix file permissions to 600. Create `policy.json` with your own destination, date and prices. Use a regular UTF-8 file of at most 8,192 bytes with unique JSON keys. The following **invented rates** illustrate the units only. This example does not provision a bucket.

```json
{
  "bucket": "example-kern-archive",
  "region": "eu-central-1",
  "owner": "123456789012",
  "prefix": "ledger",
  "retainUntil": "2032-01-01",
  "storageClass": "STANDARD",
  "maxBytes": 16777216,
  "maxUsd": "0.05",
  "rates": {
    "gibMonth": "0.030000",
    "write1000": "0.006000",
    "read1000": "0.000500",
    "retrievalGib": "0",
    "transferGib": "0.10"
  }
}
```

```sh
npx kern-ledger vault plan review.kledger review.kledger.checkpoint review.ledger-sign.pub policy.json review.kplan
```

Planning validates the exact signature with the supplied public key, computes the actual binary size, prices the requested retention and writes a new private plan. No network request or AWS installation is needed. The plan includes the object name, version-independent content digest and a review hash. Check all fields before approving any upload. Refuse an incorrect owner, tariff or deadline. Treat plans and receipts as sensitive metadata.

## Cost model

Try the [interactive range comparison](https://kern-artificial.dev/en/#vault) with synthetic values. It runs the same integer cost calculation locally in your browser and accepts no archive or credentials. Use the current [regional prices](https://aws.amazon.com/s3/pricing/) and your own account terms. Rates and the ceiling are decimal USD strings with up to six fractional digits. Enter storage per GiB-month, requests per thousand, retrieval per GiB and outbound transfer per GiB. Adjust provider units if necessary. The deadline is midnight UTC at the start of the chosen date. Recalculate before locking if any assumption changes.

- `STANDARD` has no minimum in this model. `GLACIER_IR` is Glacier Instant Retrieval. Budget at least 128 KiB and 90 days per archive for that class. Enter a nonzero retrieval rate for it. See [S3 storage classes](https://aws.amazon.com/s3/faqs/). Offline classes that need a separate restore job are outside this workflow.
- The estimate rounds each component up to a microdollar. It uses 30-day months and one extra day, four write/list-class and four read-class requests plus retrieval and transfer for two downloads. The model covers one normal deposit with readback and one later recovery. Additional checks, retries and later storage are extra.
- `maxBytes` applies to billable bytes. `maxUsd` applies to this estimate per object. A plan above either cap returns status 1 and cannot authorize a lock. The cap does not control the provider's final invoice, taxes, replication, cost of extra versions or account-wide spending. Configure a separate billing alert and retention lifecycle.
- Consolidate small events into signed ranges. Compare both classes. Once verified, retire that exact range before starting another. Avoid repeatedly uploading the entire growing history. Keep prior receipts in a second location with their trusted public keys and keep decryption keys separately available for the full lifetime.

## Deposit one approved range

Use a private general-purpose S3 bucket in a dedicated account with versioning and [Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html) enabled. Block public access. Restrict writes to this identity and prefix, require TLS, conditional creation and compliance retention, and set permitted minimum and maximum retention in bucket policy. Keep delete, lifecycle and policy administration separate. Use an AWS CLI v2 release with [conditional PUT support](https://docs.aws.amazon.com/cli/latest/reference/s3api/put-object.html), on a trusted PATH. Use short-lived credentials through your normal AWS profile. Never put credentials in the plan or shell arguments. Kern ignores configured custom endpoint URLs.

Grant only the required bucket operations (`s3:GetBucketVersioning`, `s3:GetBucketObjectLockConfiguration` and prefix-limited `s3:ListBucketVersions`) and object operations (`s3:PutObject`, `s3:PutObjectRetention`, `s3:GetObjectVersion` and `s3:GetObjectRetention`). Grant `s3:GetObjectLegalHold` for hold visibility. Additional KMS permissions and durable key custody apply if using a customer-managed encryption key. Configure and test your own policies separately. Standard AWS account numbers are twelve digits. Use simple lowercase bucket names, a single alphanumeric prefix with optional hyphens or underscores, and the bucket's region.

Review the destination, signer, digest, first and last sequence, **UTC deadline**, storage class and estimated cost in the private plan. Only proceed for data that may be retained this long. A successful write can incur charges and cannot normally be undone before the deadline, even when the CLI fails to return a receipt. The approval hash confirms your reviewed plan. It is not a permission or external signature. Supply that exact hash manually, on the same UTC day.

```sh
npx kern-ledger vault lock review.kplan review.kledger review.kledger.checkpoint review.ledger-sign.pub review.kreceipt --approve REVIEWED_HASH
```

Kern checks versioning, Object Lock and existing versions. It uses a single conditional PUT with a SHA-256 checksum, COMPLIANCE and the requested expiry, then reads the exact version back and checks size, class, retention, payload and signature. It stages only encrypted data and signed metadata in a private temporary directory. Ensure sufficient temporary disk space. Keep the receipt and matching plan offline with independent integrity protection. The public signature authenticates the range. It does not authenticate storage metadata, account ownership or billing.

If a write is interrupted, keep the backup and **reconcile before retrying**. This command never writes to the bucket and can use a prior day's plan.

```sh
npx kern-ledger vault reconcile review.kplan review.ledger-sign.pub recovered.kreceipt
```

Only a single unambiguous current version with matching content and retention qualifies. A conflicting version, delete marker or ambiguous listing requires operator review. Do not change the prefix to force another write. The stable name deduplicates the same start sequence within one prefix. It does not detect overlaps between different prefixes, starts or accounts. Keep a range inventory and budget for additional reads.

## Verify and recover

Protect the original receipt from substitution. Check its owner, bucket, prefix, version, digest and expected range against your independent inventory. A different signed range could be genuine and still be the wrong backup. Use the original public key from a trusted source.

```sh
npx kern-ledger vault verify review.kreceipt review.ledger-sign.pub
npx kern-ledger vault recover review.kreceipt review.ledger-sign.pub restored
npx kern-ledger sync restored/range.kledger restored/range.kledger.checkpoint review.ledger-sign.pub --dir replica --key dev.ledger-key
npx kern-ledger verify --dir replica --key dev.ledger-key --public review.ledger-sign.pub --checkpoint restored/range.kledger.checkpoint --exact
```

Both reads request the receipt's version directly, even behind a newer version or delete marker. Verification requires active COMPLIANCE retention through the exact approved date and matching storage class. Recovery still permits a valid signed object with unconfirmed protection, for example after expiry. In that case it reports `protected: false`. Recovery creates a new private directory with the encrypted range and checkpoint, never overwriting existing files. Use the original decryption key to open a fresh replica. Allow enough disk space for temporary data, recovered files and a new ledger. If a local write fails, keep the receipt, inspect the incomplete directory and retry in a new location.

## Retire a local range only after a recovery drill

This optional command **removes local details** and starts a new linked range. It requires the exact local backup, an independently trusted public key, the checkpoint and a verified active remote version for the same range. Compare the restored program first. Supply the reviewed tip explicitly.

```sh
npx kern-ledger archive review.kledger --key dev.ledger-key --expected REVIEWED_TIP --checkpoint review.kledger.checkpoint --public review.ledger-sign.pub --receipt review.kreceipt
```

Without `--receipt` the original local workflow stays available and does not check remote retention. No Vault operation automatically retires history or deletes storage. Restore each retired range independently. Check the same ledger ID, contiguous sequence and each new checkpoint's `previous` against the prior `tip`. Schedule periodic drills and alert well before expiry. Object Lock protects a version, not its visibility or availability. Follow your retention policy for authorised expiry of current and noncurrent versions and delete markers. Expiration alone does not stop storage charges.

## Node API

Import `planVault(bundle, checkpoint, trusted, policy)`, `encodeVault(bundle, checkpoint, trusted)` and `decodeVault(bytes, trusted)` from `kern-ledger/vault` or `kern-graph/vault` for offline work. Remote calls return promises. Use `lockVault(plan, bundle, checkpoint, trusted, approval)` or read-only `reconcileVault(plan, trusted)` for a receipt, `verifyVault(receipt, trusted)` for status and `recoverVault(receipt, trusted)` for the signed range and status. Pass `receipt` in the ledger's `archive` options to require a remote check. Keep signing and decryption keys out of Vault.
