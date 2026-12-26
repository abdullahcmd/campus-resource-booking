import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, username: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill('pass1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
}

const inDays = (days: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(Date.now() + days * 86_400_000);

async function book(page: Page, roomId: string, start: string, end: string, purpose: string) {
  await page.getByLabel('Study room').selectOption(roomId);
  await page.getByLabel('Date').fill(inDays(7));
  await page.getByLabel('Start time').fill(start);
  await page.getByLabel('End time').fill(end);
  await page.getByLabel('Purpose').fill(purpose);
  await page.getByRole('button', { name: 'Book room' }).click();
}

test('student1 logs in, creates a booking and sees it in the list', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await login(page, 'student1');
  await expect(page).toHaveURL(/\/dashboard/);

  // The server HTML must not allow a submit before React is ready.
  const html = await (await page.request.get('/dashboard')).text();
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Book room/);

  await book(page, 'room-102', '10:00', '11:00', 'E2E group study');
  const row = page.getByRole('list', { name: 'My bookings' }).getByRole('listitem').filter({ hasText: 'E2E group study' });
  await expect(row).toContainText('pending');

  // Still there after a reload, so it was saved and is not only the optimistic row.
  await page.reload();
  await expect(row).toContainText('Jinnah Room');
});

test('an overlapping booking is rolled back and shows the API message', async ({ page }) => {
  await page.goto('/login');
  await login(page, 'student1');
  const list = page.getByRole('list', { name: 'My bookings' });

  await book(page, 'room-201', '14:00', '15:00', 'First group');
  await expect(list.getByRole('listitem').filter({ hasText: 'First group' })).toContainText('pending');

  await book(page, 'room-201', '14:30', '15:30', 'Second group');
  await expect(page.getByRole('form').getByRole('alert')).toContainText('Salam Room is already booked from 14:00 to 15:00');
  await expect(list.getByText('Second group')).toHaveCount(0);
});

test('only staff can open the staff page', async ({ page, browser }) => {
  await page.goto('/login');
  await login(page, 'student1');
  await expect(page).toHaveURL(/\/dashboard/);
  expect((await page.goto('/staff'))?.status()).toBe(403);
  await expect(page.getByRole('heading', { name: 'This page is for staff' })).toBeVisible();

  const staffPage = await (await browser.newContext()).newPage();
  await staffPage.goto('/staff');
  await login(staffPage, 'staff1');
  const seeded = staffPage.getByRole('row').filter({ hasText: 'Database systems revision' });
  await seeded.getByRole('button', { name: 'Confirm' }).click();
  await expect(seeded).toContainText('confirmed');
  await expect(seeded.getByRole('button', { name: 'Mark completed' })).toBeVisible();
});

test('rooms can be searched and an unknown room returns the custom 404', async ({ page }) => {
  await page.goto('/resources');
  await expect(page.getByText('Page 1 of 3')).toBeVisible();
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 3')).toBeVisible();
  await page.getByLabel(/Search by room/).fill('turing');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('link', { name: 'Turing Room' })).toBeVisible();

  expect((await page.goto('/resources/unknown'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'We could not find that study room' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toContainText('FA23-BCS-052');
});
