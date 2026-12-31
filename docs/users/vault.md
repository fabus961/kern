# Ledger Vault

[Ledger](ledger.md) · [Decision and trust boundary](../decisions/ADR-009-vault.md)

Vault prepares a single encrypted Ledger range and its signed checkpoint for time-limited, write-once storage. Keep the public key independently pinned. Never send a decryption key, a signing key or credentials with an archive. The browser does not upload data. Export its history and use the [local import workflow](ledger.md#move-a-local-editor-export-to-node) if you work in the editor.

## Price an archive offline

First follow the Ledger guide to export `review.kledger`, sign its exact tip and verify the backup. Set the Unix file permissions to 600. Create `policy.json` with your own destination, date and prices. The following **invented rates** illustrate the units only. This example does not provision a bucket.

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
npx kern ledger vault plan review.kledger review.kledger.checkpoint review.ledger-sign.pub policy.json review.kplan
```

Planning validates the exact signature with the supplied public key, computes the actual binary size, prices the requested retention and writes a new private plan. No network request or AWS installation is needed. The plan includes the object name, version-independent content digest and a review hash. Check all fields before approving any upload. Refuse an incorrect owner, tariff or deadline. Treat plans and receipts as sensitive metadata.

## Cost model

Use the current [regional prices](https://aws.amazon.com/s3/pricing/) and your own account terms. Rates and the ceiling are decimal USD strings with up to six fractional digits. Enter storage per GiB-month, requests per thousand, retrieval per GiB and outbound transfer per GiB. Adjust provider units if necessary. The deadline is midnight UTC at the start of the chosen date. Recalculate before locking if any assumption changes.

- `STANDARD` has no minimum in this model. `GLACIER_IR` is Glacier Instant Retrieval. Budget at least 128 KiB and 90 days per archive for that class. Enter a nonzero retrieval rate for it. See [S3 storage classes](https://aws.amazon.com/s3/faqs/). Offline classes that need a separate restore job are outside this workflow.
- The estimate rounds each component up to a microdollar. It uses 30-day months and one extra day, four write/list-class and four read-class requests plus retrieval and transfer for two downloads. The model covers one normal deposit with readback and one later recovery. Additional checks, retries and later storage are extra.
- `maxBytes` applies to billable bytes. `maxUsd` applies to this estimate per object. A plan above either cap returns status 1 and cannot authorize a lock. The cap does not control the provider's final invoice, taxes, replication, cost of extra versions or account-wide spending. Configure a separate billing alert and retention lifecycle.
- Consolidate small events into signed ranges. Compare both classes. Once verified, retire that exact range before starting another. Avoid repeatedly uploading the entire growing history. Keep prior receipts in a second location with their trusted public keys and keep decryption keys separately available for the full lifetime.
