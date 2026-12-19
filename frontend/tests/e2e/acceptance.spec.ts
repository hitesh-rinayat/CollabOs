import { expect, test } from '@playwright/test';

test('27-step Final Acceptance Test: Brand to Creator end-to-end collaboration', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  const ts = Date.now();
  const brandEmail = `e2e_brand_${ts}@example.test`;
  const creatorEmail = `e2e_creator_${ts}@example.test`;
  const campaignTitle = `E2E Nagpur Coffee Launch ${ts}`;

  // 1. Open landing page & check responsive 360px overflow
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.getByText('Your Next Great Collaboration Starts Here.')).toBeVisible();
  const overflow360 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow360).toBe(false);

  await page.setViewportSize({ width: 1280, height: 800 });

  // 2-4. Register Brand, complete onboarding, open brand dashboard
  await page.goto('/register?type=brand');
  await page.getByLabel('Full name').fill('E2E Brand Owner');
  await page.getByLabel('Email').fill(brandEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByLabel('Business name').fill('Nagpur E2E Cafe');
  await page.getByRole('button', { name: /Create brand account/i }).click();
  await expect(page).toHaveURL(/\/brand\/overview/);
  await expect(page.getByText('Welcome back, Nagpur E2E Cafe')).toBeVisible();

  // 5-6. Create 6-step campaign and publish
  await page.goto('/brand/campaigns/new');
  await page.getByLabel('Campaign title').fill(campaignTitle);
  await page.getByLabel('Campaign description').fill('Looking for local Nagpur food creators to feature our pour-over flight.');
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Publish Campaign' }).click();
  await expect(page).toHaveURL(/\/brand\/campaigns\/\d+/);
  await expect(page.getByText(campaignTitle)).toBeVisible();

  // 7. Log out
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');

  // 8-9. Register Creator & complete onboarding
  await page.goto('/register?type=creator');
  await page.getByLabel('Full name').fill('E2E Creator User');
  await page.getByLabel('Email').fill(creatorEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByLabel('Creator display name').fill('Nagpur Foodie E2E');
  await page.getByLabel('Instagram URL (optional)').fill('https://instagram.com/nagpure2e');
  await page.getByRole('button', { name: /Create creator account/i }).click();
  await expect(page).toHaveURL(/\/creator\/overview/);

  // 10-12. Discover campaign, open details, apply with proposal
  await page.goto('/creator/campaigns');
  await expect(page.getByText(campaignTitle)).toBeVisible();
  await page.locator('div', { hasText: campaignTitle }).getByRole('button', { name: /View & Apply/i }).first().click();
  await expect(page.getByText(campaignTitle)).toBeVisible();
  await page.getByRole('button', { name: 'Apply to Campaign' }).click();
  await page.getByLabel('Content concept & opening hook').fill('Opening 3-second pour-over steam shot with Nagpur cafe walkthrough.');
  await page.getByRole('button', { name: 'Submit Proposal' }).click();
  await expect(page.getByText('Application submitted!')).toBeVisible();

  // 13-16. Log in as Brand, review application, accept creator, open workspace
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(brandEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/brand\/overview/);

  await page.goto('/brand/applications');
  await page.getByRole('button', { name: 'Review in Campaign' }).first().click();
  await page.getByRole('button', { name: /Accept & Create Room/i }).click();
  await page.getByRole('button', { name: 'Accept & Create Workspace' }).click();
  await expect(page).toHaveURL(/\/brand\/collaborations\/\d+/);
  const collabUrl = page.url();
  const collabId = collabUrl.split('/').pop();

  // 17. Review deliverables tab
  await page.getByRole('tab', { name: /Deliverables/i }).click();
  await expect(page.getByText(/45-second product showcase reel/i)).toBeVisible();

  // 18-19. Log in as Creator & submit content v1
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(creatorEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.goto(`/creator/collaborations/${collabId}?tab=submissions`);
  await page.getByLabel('Content draft URL (Drive/Frame/Dropbox)').fill('https://drive.google.com/file/d/e2e-v1');
  await page.getByLabel('Creator submission notes').fill('Initial v1 cut');
  await page.getByRole('button', { name: 'Submit for Brand Review' }).click();
  await expect(page.getByText('Version v1')).toBeVisible();

  // 20-21. Log in as Brand & request revision
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(brandEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.goto(`/brand/collaborations/${collabId}?tab=submissions`);
  await page.getByRole('button', { name: 'Request Revision' }).click();
  await page.getByLabel(/Feedback/i).fill('Please add Dharampeth location text in the first 3 seconds.');
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('Revision Loop Active')).toBeVisible();

  // 22. Resubmit v2 as Creator
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(creatorEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.goto(`/creator/collaborations/${collabId}?tab=submissions`);
  await page.getByLabel('Content draft URL (Drive/Frame/Dropbox)').fill('https://drive.google.com/file/d/e2e-v2');
  await page.getByLabel('Creator submission notes').fill('Added Dharampeth overlay in first 3 seconds');
  await page.getByRole('button', { name: 'Submit for Brand Review' }).click();
  await expect(page.getByText('Version v2')).toBeVisible();

  // 23. Approve v2 as Brand
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(brandEmail);
  await page.getByLabel('Password').fill('E2ePass123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.goto(`/brand/collaborations/${collabId}?tab=submissions`);
  await page.getByRole('button', { name: 'Approve' }).first().click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('Approved').first()).toBeVisible();

  // 24. Mark content published
  await page.getByRole('tab', { name: 'Publication' }).click();
  await page.getByLabel('Live Instagram / YouTube publication URL').fill('https://instagram.com/reel/e2e-published');
  await page.getByRole('button', { name: 'Mark Content as Published' }).click();
  await expect(page.getByText('https://instagram.com/reel/e2e-published')).toBeVisible();

  // 25. Record campaign performance
  await page.getByRole('tab', { name: 'Performance' }).click();
  await page.getByLabel('Views').fill('12000');
  await page.getByLabel('Likes').fill('600');
  await page.getByRole('button', { name: 'Save Metrics Entry' }).click();
  await expect(page.getByText('12,000')).toBeVisible();

  // 26. Update payment status (full payment)
  await page.getByRole('tab', { name: 'Payments' }).click();
  await page.getByLabel('Amount ₹').fill('6000');
  await page.getByRole('button', { name: 'Add Payment Record' }).click();
  await expect(page.getByText('Fully Paid').first()).toBeVisible();

  // 27. Complete collaboration & verify persistence across reload
  await page.getByRole('button', { name: 'Complete Collaboration' }).click();
  await page.getByRole('button', { name: 'Mark Completed' }).click();
  await expect(page.getByText('Completed').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('Completed').first()).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
