# ADR-009 · Immutable Ledger retention

[Ledger design](ADR-008-ledger.md) · [Ledger operations](../users/ledger.md) · [Security](../../SECURITY.md)

## L-13 · Decision and boundaries

Use an optional external write-once store. The first target is a private general-purpose S3 bucket with versioning and Object Lock enabled. Require **COMPLIANCE** and an explicit UTC retention deadline on the exact object version. A signed local file alone detects changes. Only the storage service enforces retention. Governance mode, a bucket default, a current key without a pinned version, or a successful PUT alone cannot establish that a specific version is protected.

The operator owns the destination, billing, lifecycle, credentials, signing authority and recovery keys. No service is provisioned automatically. The editor and ordinary Ledger commands remain local. Test with disposable synthetic data only. Do not retain material subject to earlier deletion requirements. Once accepted, a compliance lock cannot normally be shortened. Explicit version deletion must fail during retention even for the storage administrator. An account closure, a lost key or an unavailable provider can still prevent recovery. Use independent copies for disaster recovery.

## L-14 · Cost and format

Store one signed, encrypted range per object. Decode the textual frame encoding to binary for transport. Do not store decrypted history, service credentials, local paths or keys. Keep the existing portable file format and verify the exact signed range on reconstruction. Prefer batches of changes over one object per event. Use one stable object name per ledger and first sequence. Avoid repeated growing snapshots. Close one range and start the next from its predecessor.

Require a local preview using owner-supplied rates, maximum object bytes and a per-object cost ceiling. Account for minimum billable size and duration, requests, readback and a recovery. Show the cost assumptions separately. A preview is not a cloud billing cap. Actual cost depends on region, tariff changes, taxes, replication, retries, extra reads and storage beyond the requested deadline. Expiry of a lock does not delete data.

## L-15 to L-17 · Acceptance

- Bind the upload to the reviewed plan, payload, signer, target and expiry. Reject an unapproved, stale or over-budget operation before contacting storage.
- Check bucket capabilities. Use conditional creation. Reject conflicts and ambiguous histories. Recover interrupted writes by readback. Record the version ID only after checking compliance retention, content and signature.
- Read a pinned version even if a different object or delete marker becomes current. Restore to a new directory. Never retire local details automatically. Recheck the remote proof before optional local retirement.
- Verify with synthetic tests, including a real service implementing retention semantics on an isolated local network. Record the service and limits of the test. Publish the release, pinned manuals and both website languages.

## Platform references

- [S3 Object Lock semantics](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html) and [configuration](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-configure.html)
- [Conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html) and [upload options](https://docs.aws.amazon.com/cli/latest/reference/s3api/put-object.html)
- [Storage classes and minimums](https://aws.amazon.com/s3/faqs/) and [regional pricing](https://aws.amazon.com/s3/pricing/)

## L-17 · Acceptance evidence

Run `npm run verify:vault` from a source checkout on macOS or Linux with a local Docker engine, Bash and a shared system temporary folder. The first run may download images. The drill pins RustFS and AWS CLI v2 images by digest in [the harness](../../tools/vault-integration.mjs). No ports are exposed. A temporary client joins the service's isolated network namespace. The adapter supplies a loopback endpoint and translates the synthetic AWS account number to a local canonical owner ID. Credentials, keys and storage are disposable. The drill removes its own container and temporary files on normal exit.

In the local run, the signed range with ten synthetic upload events occupied 3,244 bytes against a 3,691-byte portable bundle without the separate checkpoint. These are sample sizes. The savings depend on segment size, content and metadata. Minimum billing can outweigh the difference. A second conditional PUT was refused, deleting the locked version returned access denied, and a delete marker hid the current key. Kern still verified and recovered the original range and checkpoint byte for byte, retired the exact local range and opened the recovered replica. Offline regression tests also cover cost and size caps, lost responses, conflicting listings, inadequate retention, incorrect keys and damaged content.

This checks protocol behavior on a disposable implementation. It does not certify AWS account controls, real-world durability, prices or a specific operator's bucket. Destroying the local service destroys its temporary data. Before relying on a deployment, its owner must test a non-sensitive range in the intended environment with approved costs and deadlines, review IAM and lifecycle policy, independently secure the keys and receipt, then repeat recovery periodically.
