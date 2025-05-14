import { test, expect, Page } from '@playwright/test';
import { 
  testRtlPage, 
  verifyRtlElement, 
  verifyRtlButton, 
  testRtlForm, 
  verifyHebrewDateFormat, 
  testRtlCalendar 
} from './utils/rtl-helpers';

/**
 * Example test file showing how to use the RTL helper utilities
 * This serves as a practical example and documentation for developers
 */

// Sample set of pages to test
const PAGES_TO_TEST = [
  { path: '/clients', name: 'Clients', hasForm: false, hasTable: true },
  { path: '/invoices/create', name: 'Create Invoice', hasForm: true, hasTable: false },
  { path: '/settings', name: 'Settings', hasForm: true, hasTable: false }
];

test.describe('RTL Helper Functions Usage Examples', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    // Navigate to login page and perform authentication if needed
    await page.goto('/');
    // Add authentication logic here if required
  });

  // Example 1: Basic RTL page test
  test('check basic RTL page properties', async ({ page }: { page: Page }) => {
    for (const { path, name } of PAGES_TO_TEST) {
      // Use our helper function to test RTL basics
      await testRtlPage(page, path);
      console.log(`✓ Basic RTL check passed for ${name}`);
    }
  });

  // Example 2: Verify specific elements have RTL properties
  test('verify specific elements have RTL properties', async ({ page }: { page: Page }) => {
    await page.goto('/clients');
    
    // Find heading and verify it has RTL properties
    const heading = page.locator('h1.page-heading');
    const hasRtlProperties = await verifyRtlElement(heading);
    expect(hasRtlProperties).toBeTruthy();
    
    // Check search input
    const searchInput = page.locator('input[placeholder*="חיפוש"]');
    const inputHasRtl = await verifyRtlElement(searchInput);
    expect(inputHasRtl).toBeTruthy();
  });

  // Example 3: Test RTL button layout
  test('verify buttons have correct RTL layout', async ({ page }: { page: Page }) => {
    await page.goto('/clients');
    
    // Find buttons with icons and test them
    const addButton = page.locator('a', { hasText: 'לקוח חדש' });
    await verifyRtlButton(addButton);
    
    // Test filter button
    const filterButton = page.locator('button', { hasText: 'סינון' });
    await verifyRtlButton(filterButton);
  });

  // Example 4: Test form fields in RTL
  test('check form fields have RTL properties', async ({ page }: { page: Page }) => {
    // Test only pages with forms
    for (const { path, name, hasForm } of PAGES_TO_TEST) {
      if (hasForm) {
        await page.goto(path);
        await testRtlForm(page);
        console.log(`✓ Form RTL check passed for ${name}`);
      }
    }
  });

  // Example 5: Verify Hebrew date format
  test('verify dates are displayed in Hebrew format', async ({ page }: { page: Page }) => {
    await page.goto('/invoices');
    
    // Check cells for date format
    const dateCell = page.locator('td.p-4.text-right').nth(4); // Adjust index as needed
    const dateText = await dateCell.textContent();
    
    const isHebrewFormat = verifyHebrewDateFormat(dateText);
    expect(isHebrewFormat).toBeTruthy();
  });

  // Example 6: Comprehensive page test
  test('comprehensive RTL check for invoice create page', async ({ page }: { page: Page }) => {
    await page.goto('/invoices/create');
    
    // 1. Basic RTL check
    await expect(page.locator('div[dir="rtl"]')).toBeVisible();
    
    // 2. Form elements check
    await testRtlForm(page);
    
    // 3. Check specific components
    const clientDropdown = page.locator('#client');
    expect(await verifyRtlElement(clientDropdown)).toBeTruthy();
    
    // 4. Check calendar popup
    const calendarButton = page.locator('button', { hasText: 'בחר תאריך' });
    await calendarButton.click();
    
    // Verify calendar popup has RTL layout
    const calendarPopup = page.locator('.popover-content .calendar');
    expect(await verifyRtlElement(calendarPopup)).toBeTruthy();
    
    // 5. Check buttons
    const saveButton = page.locator('button', { hasText: 'שמור' }).first();
    await verifyRtlButton(saveButton);
  });
}); 