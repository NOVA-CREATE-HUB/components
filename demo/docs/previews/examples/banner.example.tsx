import { useState } from "react";
import { Banner, Button } from "@nova-create-hub/components";

export function BannerExample() {
  const [dismissed, setDismissed] = useState(false);

  return (
    <div style={{ display: "grid", gap: 16, width: "100%" }}>
      <Banner
        variant="warning"
        heading="GHS 30,000 application fee due"
        subtext="Pay the application fee at the bank, then upload the pay-in slip. Finance verifies it to unlock submission."
        actions={
          <>
            <Button variant="secondary">Upload evidence</Button>
            <Button variant="primary">Pay now</Button>
          </>
        }
      />
      <Banner
        variant="success"
        heading="Application submitted"
        subtext="Your accreditation application is with the Council for review."
      />
      <Banner
        variant="danger"
        heading="Payment failed"
        subtext="The card was declined. Update your payment details and try again."
        actions={<Button variant="secondary">Update payment details</Button>}
      />
      {dismissed ? null : (
        <Banner
          variant="info"
          subtext="A new version of the accreditation checklist is available for the current cycle. Review the changes before submitting your application."
          onClose={() => setDismissed(true)}
        />
      )}
    </div>
  );
}
