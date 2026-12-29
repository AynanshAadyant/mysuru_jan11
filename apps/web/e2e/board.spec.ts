import { expect, test } from '@playwright/test';

const SAMPLE_TRAVELERS = {
  items: [
    {
      id: 'peer-1',
      name: 'Aynansh Aadyant',
      college: 'MAIT',
      origin_city: 'Delhi / NCR',
      origin_lat: 28.6139,
      origin_lng: 77.209,
      avatar_emoji: '🧑‍💻',
      role: 'SE',
      mode: 'TRAIN',
      transport_ref: '12782 Swarna Jayanti',
      boarding_at: '2027-01-09T05:10:00+05:30',
      arrival_city: 'MYS',
      arrival_at: '2027-01-11T02:30:00+05:30',
      campus_eta: '2027-01-11T07:00:00+05:30',
      status: 'IN_TRANSIT',
      progress: 42,
      location_note: 'Crossing Bhopal',
      free_to_meet: true,
      status_updated_at: '2027-01-09T18:00:00Z',
      contacts: {
        phone: null,
        email: null,
        linkedin_url: null,
        instagram_handle: null,
        telegram_handle: '@aynansh',
      },
      is_friend: false,
    },
  ],
  total: 12,
  limit: 10,
  offset: 0,
  has_more: true,
};

test.describe('Post-Build Browser E2E — Mobile & PC', () => {
  test('Mobile (390x844): shows bottom tray, Show More drawer, and gated Show Contacts', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No cookie' } }),
      }),
    );
    await page.route('**/api/travelers**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_TRAVELERS),
      }),
    );

    await page.goto('/');
    await expect(page.getByText('Infosys Mysuru · Jan 11')).toBeVisible();
    await expect(page.getByText('Aynansh Aadyant')).toBeVisible();

    // Expand card -> contacts hidden until Show Contacts clicked
    await page.getByText('Aynansh Aadyant').click();
    await expect(page.getByText('Telegram: @aynansh')).toBeHidden();
    await page.getByRole('button', { name: /Show Contacts/i }).click();
    await expect(page.getByText('Telegram: @aynansh')).toBeVisible();

    // Show More opens chat-style DirectoryDrawer
    await page.getByRole('button', { name: /Show More/i }).click();
    await expect(page.getByRole('dialog', { name: /Peer Directory/i })).toBeVisible();
  });

  test('PC (1280x800): left hovering panel expands to full height with arrow button', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No cookie' } }),
      }),
    );
    await page.route('**/api/travelers**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_TRAVELERS),
      }),
    );

    await page.goto('/');
    const expandBtn = page.getByRole('button', { name: /Expand peer list to full height/i });
    await expect(expandBtn).toBeVisible();
    await expandBtn.click();
    await expect(page.getByRole('button', { name: /Collapse peer list/i })).toBeVisible();
  });
});
