import { test, expect, Page } from '@playwright/test';
import { 
  testRtlPage, 
  verifyRtlElement, 
  verifyRtlButton, 
  testRtlForm, 
  testRtlCalendar 
} from './utils/rtl-helpers';

/**
 * Comprehensive RTL test for the entire application
 * This test can be run as a regular health check for RTL compliance
 */

// All pages in the application
const ALL_PAGES = [
  { path: '/clients', name: 'Clients', hasTable: true, hasForm: false, hasSearch: true },
  { path: '/invoices', name: 'Invoices', hasTable: true, hasForm: false, hasSearch: true },
  { path: '/invoices/create', name: 'Create Invoice', hasTable: false, hasForm: true, hasSearch: false },
  { path: '/email-logs', name: 'Email Logs', hasTable: true, hasForm: false, hasSearch: true },
  { path: '/settings', name: 'Settings', hasTable: false, hasForm: true, hasSearch: false },
  { path: '/help', name: 'Help', hasTable: false, hasForm: true, hasSearch: true }
];

// Define all common RTL elements to check
const RTL_ELEMENTS = {
  heading: 'h1.page-heading',
  searchInput: 'input[placeholder*="חיפוש"]',
  button: 'button, a.button',
  table: 'table[dir="rtl"]',
  tableHeader: 'th.text-right',
  tableCell: 'td.text-right',
  formLabel: 'label.text-right, label.block.text-right',
  formInput: 'input.text-right, input[dir="rtl"]',
  selectTrigger: '.w-[180px].text-right',
  calendar: '.calendar.rtl',
  card: '.card',
  accordion: '.accordion'
};

test.describe('Comprehensive RTL Health Check', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    // Navigate to login page and perform authentication if needed
    await page.goto('/');
    // Add authentication logic here if required
  });

  // Test 1: Check basic RTL directionality on all pages
  test('all pages have proper RTL directionality', async ({ page }: { page: Page }) => {
    // For each page in the application
    for (const { path, name } of ALL_PAGES) {
      // Test basic RTL directionality
      await testRtlPage(page, path);
      console.log(`✓ Page ${name}: Basic RTL directionality - PASS`);
    }
  });

  // Test 2: Check tables in pages that have them
  test('tables have proper RTL layout', async ({ page }: { page: Page }) => {
    // For each page with tables
    for (const { path, name, hasTable } of ALL_PAGES) {
      if (hasTable) {
        await page.goto(path);
        
        // Check table direction
        const table = page.locator(RTL_ELEMENTS.table);
        await expect(table).toBeVisible();
        
        // Check headers and cells alignment
        const headers = page.locator(RTL_ELEMENTS.tableHeader);
        const cells = page.locator(RTL_ELEMENTS.tableCell);
        
        expect(await headers.count()).toBeGreaterThan(0);
        expect(await cells.count()).toBeGreaterThan(0);
        
        console.log(`✓ Page ${name}: Table RTL layout - PASS`);
      }
    }
  });

  // Test 3: Check forms in pages that have them
  test('forms have proper RTL layout', async ({ page }: { page: Page }) => {
    // For each page with forms
    for (const { path, name, hasForm } of ALL_PAGES) {
      if (hasForm) {
        await page.goto(path);
        
        // Use the helper to test forms
        await testRtlForm(page);
        
        console.log(`✓ Page ${name}: Form RTL layout - PASS`);
      }
    }
  });

  // Test 4: Check search fields
  test('search fields have proper RTL layout', async ({ page }: { page: Page }) => {
    // For each page with search
    for (const { path, name, hasSearch } of ALL_PAGES) {
      if (hasSearch) {
        await page.goto(path);
        
        // Check search input
        const searchInput = page.locator(RTL_ELEMENTS.searchInput);
        await expect(searchInput).toBeVisible();
        
        // Verify search icon position (should be on the right in RTL)
        const searchIcon = page.locator('.absolute.right-3');
        await expect(searchIcon).toBeVisible();
        
        console.log(`✓ Page ${name}: Search field RTL layout - PASS`);
      }
    }
  });

  // Test 5: Check buttons with icons
  test('buttons have proper icon placement for RTL', async ({ page }: { page: Page }) => {
    // For each page
    for (const { path, name } of ALL_PAGES) {
      await page.goto(path);
      
      // Find all buttons
      const buttonsPromise = page.locator('button, a.btn, a[href]').all();
      const buttons = await buttonsPromise;
      
      // For buttons with icons, verify RTL layout
      for (const button of buttons) {
        const hasIcon = await button.locator('svg, .h-4.w-4').count() > 0;
        
        if (hasIcon) {
          await verifyRtlButton(button);
        }
      }
      
      console.log(`✓ Page ${name}: Button icon placement - PASS`);
    }
  });

  // Test 6: Verify all cards have proper RTL layout
  test('cards have proper RTL layout', async ({ page }: { page: Page }) => {
    for (const { path, name } of ALL_PAGES) {
      await page.goto(path);
      
      // Find all cards
      const cardsPromise = page.locator(RTL_ELEMENTS.card).all();
      const cards = await cardsPromise;
      
      for (const card of cards) {
        // Check card title is right-aligned
        const cardTitle = card.locator('.card-title, h3');
        
        if (await cardTitle.count() > 0) {
          const isRightAligned = await verifyRtlElement(cardTitle.first());
          expect(isRightAligned).toBeTruthy();
        }
        
        // Check card content
        const cardContent = card.locator('.card-content, .p-4, .p-6');
        
        if (await cardContent.count() > 0) {
          const contentRtl = await verifyRtlElement(cardContent.first());
          expect(contentRtl).toBeTruthy();
        }
      }
      
      console.log(`✓ Page ${name}: Cards RTL layout - PASS`);
    }
  });

  // Test 7: Comprehensive check of specific pages
  test('specific pages have correct RTL implementation', async ({ page }: { page: Page }) => {
    // Check invoices page - a complex page with tables, filters, and actions
    await page.goto('/invoices');
    
    // Verify status dropdown
    const statusDropdown = page.locator('select[dir="rtl"]');
    if (await statusDropdown.count() > 0) {
      const hasRtl = await verifyRtlElement(statusDropdown);
      expect(hasRtl).toBeTruthy();
    }
    
    // Check action buttons row when selecting items
    const checkbox = page.locator('input[type="checkbox"]').first();
    await checkbox.click();
    
    // Action buttons should now be visible
    const actionButtons = page.locator('button[variant="outline"][size="sm"]');
    
    if (await actionButtons.count() > 0) {
      const actionButtonsArray = await actionButtons.all();
      for (const button of actionButtonsArray) {
        await verifyRtlButton(button);
      }
    }
    
    console.log('✓ Invoices page specific checks - PASS');
    
    // Reset selection
    await checkbox.click();
    
    // Check settings page tabs
    await page.goto('/settings');
    
    const tabsList = page.locator('div[role="tablist"]');
    await expect(tabsList).toBeVisible();
    
    // Tabs should have RTL styling
    const tabsPromise = page.locator('button[role="tab"]').all();
    const tabs = await tabsPromise;
    
    for (const tab of tabs) {
      await verifyRtlButton(tab);
    }
    
    console.log('✓ Settings page tabs - PASS');
  });
}); 