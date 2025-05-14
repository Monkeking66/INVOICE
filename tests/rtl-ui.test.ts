import { test, expect, Page } from '@playwright/test';

/**
 * Test file for checking RTL (Right-to-Left) UI issues across the application
 */

// Pages to test for RTL consistency
const PAGES_TO_TEST = [
  { path: '/clients', name: 'Clients' },
  { path: '/invoices', name: 'Invoices' },
  { path: '/invoices/create', name: 'Create Invoice' },
  { path: '/email-logs', name: 'Email Logs' },
  { path: '/settings', name: 'Settings' },
  { path: '/help', name: 'Help' }
];

test.describe('RTL UI Tests', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    // Navigate to login page and perform authentication if needed
    await page.goto('/');
    // Add authentication logic here if required
  });

  // Test global RTL attributes on each page
  test('pages have proper RTL directionality', async ({ page }: { page: Page }) => {
    for (const { path, name } of PAGES_TO_TEST) {
      await page.goto(path);
      await expect(page.locator('div[dir="rtl"]')).toBeVisible();
      
      // Check that the main container has RTL direction
      const mainContainer = page.locator('.space-y-6[dir="rtl"]');
      await expect(mainContainer).toBeVisible();
      
      console.log(`✓ ${name} page has proper RTL directionality`);
    }
  });

  // Test text alignment in tables
  test('tables have proper RTL text alignment', async ({ page }: { page: Page }) => {
    const pagesWithTables = ['/clients', '/invoices', '/email-logs'];
    
    for (const path of pagesWithTables) {
      await page.goto(path);
      
      // Check table has RTL direction
      const table = page.locator('table[dir="rtl"]');
      await expect(table).toBeVisible();
      
      // Check column headers are right-aligned
      const tableHeaders = page.locator('th.text-right');
      expect(await tableHeaders.count()).toBeGreaterThan(0);
      
      // Check table cells are right-aligned
      const tableCells = page.locator('td.text-right');
      expect(await tableCells.count()).toBeGreaterThan(0);
    }
  });

  // Test form field alignment
  test('form fields have proper RTL alignment', async ({ page }: { page: Page }) => {
    const pagesWithForms = ['/invoices/create', '/settings', '/help'];
    
    for (const path of pagesWithForms) {
      await page.goto(path);
      
      // Check input fields are right-aligned
      const inputs = page.locator('input.text-right');
      if (await inputs.count() > 0) {
        await expect(inputs.first()).toBeVisible();
      }
      
      // Check labels are right-aligned
      const labels = page.locator('label.text-right, label.block.text-right');
      if (await labels.count() > 0) {
        await expect(labels.first()).toBeVisible();
      }
    }
  });

  // Test button icon placement in RTL
  test('buttons have proper icon placement in RTL', async ({ page }: { page: Page }) => {
    for (const { path } of PAGES_TO_TEST) {
      await page.goto(path);
      
      // Find buttons with icons
      const buttonsWithIcons = page.locator('button .h-4.w-4, a .h-4.w-4').all();
      const buttons = await buttonsWithIcons;
      
      // For each button with an icon, check if it has appropriate RTL classes
      for (const button of buttons) {
        const parentBtn = await button.evaluateHandle((el: Element) => {
          let current: Element | null = el;
          while (current && current.tagName !== 'BUTTON' && current.tagName !== 'A') {
            current = current.parentElement;
          }
          return current;
        });
        
        // Check if parent or ancestor has flex-row-reverse
        const hasFlexRowReverse = await parentBtn.evaluate((el: Element) => {
          return el.classList.contains('flex-row-reverse') || 
                 el.querySelector('.flex-row-reverse') !== null;
        });
        
        // Check icon margin
        const hasCorrectMargin = await button.evaluate((el: Element) => {
          const styles = window.getComputedStyle(el);
          return styles.marginRight !== '0px' || styles.marginLeft === '0px';
        });
        
        // At least one RTL property should be present
        expect(hasFlexRowReverse || hasCorrectMargin).toBeTruthy();
      }
    }
  });

  // Test search fields in RTL
  test('search fields have proper RTL layout', async ({ page }: { page: Page }) => {
    const pagesWithSearch = ['/clients', '/invoices', '/email-logs', '/help'];
    
    for (const path of pagesWithSearch) {
      await page.goto(path);
      
      // Check search icon placement
      const searchIcon = page.locator('.absolute.right-3');
      await expect(searchIcon).toBeVisible();
      
      // Check search input is right-aligned and has RTL direction
      const searchInput = page.locator('input.pr-10.text-right[dir="rtl"]');
      await expect(searchInput).toBeVisible();
    }
  });

  // Test dropdown menus
  test('dropdown menus open in the correct direction', async ({ page }: { page: Page }) => {
    const pagesWithDropdowns = ['/invoices', '/invoices/create'];
    
    for (const path of pagesWithDropdowns) {
      await page.goto(path);
      
      // Find all select elements with RTL direction
      const selectsPromise = page.locator('select[dir="rtl"]').all();
      const selects = await selectsPromise;
      expect(selects.length).toBeGreaterThan(0);
      
      // Check select trigger text alignment
      const selectTrigger = page.locator('.w-[180px].text-right');
      if (await selectTrigger.count() > 0) {
        await expect(selectTrigger.first()).toBeVisible();
      }
    }
  });

  // Test Hebrew date format
  test('dates are displayed in Hebrew format', async ({ page }: { page: Page }) => {
    const pagesWithDates = ['/invoices', '/email-logs'];
    
    for (const path of pagesWithDates) {
      await page.goto(path);
      
      // Get all table cells
      const tableCellsPromise = page.locator('td.p-4.text-right').all();
      const cells = await tableCellsPromise;
      
      // Check cells with date format DD.MM.YYYY or similar Hebrew format
      let foundDateCell = false;
      for (const cell of cells) {
        const text = await cell.textContent();
        // Match Hebrew date format: DD.MM.YYYY
        if (text && /\d{2}[.\\/]\d{2}[.\\/]\d{4}/.test(text)) {
          foundDateCell = true;
          break;
        }
      }
      
      expect(foundDateCell).toBeTruthy();
    }
  });

  // Test checklist items in tables
  test('checkbox alignment in tables is correct', async ({ page }: { page: Page }) => {
    const pagesWithCheckboxes = ['/clients', '/invoices'];
    
    for (const path of pagesWithCheckboxes) {
      await page.goto(path);
      
      // Check that checkboxes are in cells with text-right alignment
      const checkboxCellsPromise = page.locator('td.text-right input[type="checkbox"]').all();
      const checkboxCells = await checkboxCellsPromise;
      expect(checkboxCells.length).toBeGreaterThan(0);
    }
  });
}); 