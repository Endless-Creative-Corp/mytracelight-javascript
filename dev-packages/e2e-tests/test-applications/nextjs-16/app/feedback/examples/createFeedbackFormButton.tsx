'use client';

import { useEffect, useState } from 'react';
import * as MyTraceLight from '@mytracelight/nextjs';

type FeedbackIntegration = ReturnType<typeof MyTraceLight.getFeedback>;

export default function CreateFeedbackFormButton() {
  const [feedback, setFeedback] = useState<FeedbackIntegration>();
  // Read `getFeedback` on the client only, to avoid hydration errors when server rendering
  useEffect(() => {
    setFeedback(MyTraceLight.getFeedback());
  }, []);

  // Don't render custom feedback button if Feedback integration isn't installed
  if (!feedback) {
    return null;
  }

  return (
    <button
      className="hover:bg-hover px-4 py-2 rounded-md"
      type="button"
      data-testid="create-form-button"
      onClick={async () => {
        const form = await feedback.createForm({
          tags: { component: 'CreateFeedbackFormButton' },
        });
        form.appendToDom();
        form.open();
      }}
    >
      Give me feedback (createForm)
    </button>
  );
}
