# Manual payment operations

The owner controls Confirm with store, WhatsApp, InstaPay and Vodafone Cash under Settings & contact. Existing configurations without a confirm flag retain the legacy enabled default; at least one method must remain enabled. Disabled methods are unavailable for new checkout requests; historical receipts retain their original preference.

- **Confirm with store:** submit the request without transferring now. The team contacts the customer to review availability, final total and payment arrangements.
- **WhatsApp:** submit the request and coordinate payment with the store through WhatsApp.
- **InstaPay / Vodafone Cash:** manual transfers outside the website to the configured destination, after the total is confirmed. The optional proof upload does not validate settlement.

Checkout does not initiate a transfer, capture funds or prove payment. Only verify payment after checking the actual bank or wallet receipt independently. Verification can be reversed but this is not a refund. Verified orders cannot be cancelled until verification is reversed after appropriate reconciliation. No provider API, bank credentials or automatic reconciliation are included. Existing orders retain their recorded preference and status.

Review configured destinations privately; test with isolated QA data and do not publish sample bank or wallet account details.
