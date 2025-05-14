import { Page, Locator, expect } from '@playwright/test';

/**
 * Helper utility functions for testing RTL (Right-to-Left) UI elements
 */

/**
 * Verifies if an element has proper RTL properties
 */
export async function verifyRtlElement(locator: Locator): Promise<boolean> {
  return await locator.evaluate((el: HTMLElement) => {
    const styles = window.getComputedStyle(el);
    
    // Check for RTL-specific properties
    const hasRtlDir = el.dir === 'rtl' || el.getAttribute('dir') === 'rtl';
    const hasTextRight = el.classList.contains('text-right');
    const hasRightAlign = styles.textAlign === 'right';
    const hasFlexRowReverse = el.classList.contains('flex-row-reverse');
    
    return hasRtlDir || hasTextRight || hasRightAlign || hasFlexRowReverse;
  });
}

/**
 * Tests a page for basic RTL compliance
 */
export async function testRtlPage(page: Page, path: string): Promise<void> {
  await page.goto(path);
  
  // Check for RTL container
  await expect(page.locator('div[dir="rtl"]')).toBeVisible();
  
  // Look for common RTL issues
  const rightAlignedElements = page.locator('.text-right');
  expect(await rightAlignedElements.count()).toBeGreaterThan(0);
}

/**
 * Tests if a button with an icon has proper RTL layout
 */
export async function verifyRtlButton(button: Locator): Promise<void> {
  // Check for flex-row-reverse
  const hasFlexRowReverse = await button.evaluate((el: HTMLElement) => {
    return el.classList.contains('flex-row-reverse') || 
           el.querySelector('.flex-row-reverse') !== null;
  });
  
  // Check icon margin - in RTL, icons should have margin-right, not margin-left
  const icon = button.locator('.h-4.w-4, svg');
  if (await icon.count() > 0) {
    const hasCorrectMargin = await icon.first().evaluate((el: HTMLElement) => {
      const styles = window.getComputedStyle(el);
      return styles.marginRight !== '0px' || styles.marginLeft === '0px';
    });
    
    // Ensure at least one of the RTL properties is correct
    expect(hasFlexRowReverse || hasCorrectMargin).toBeTruthy();
  }
}

/**
 * Tests forms for RTL compliance
 */
export async function testRtlForm(page: Page): Promise<void> {
  // Test labels alignment
  const labels = page.locator('label');
  for (let i = 0; i < Math.min(await labels.count(), 5); i++) {
    const label = labels.nth(i);
    const isRightAligned = await label.evaluate((el: HTMLElement) => {
      const styles = window.getComputedStyle(el);
      return styles.textAlign === 'right' || 
             el.classList.contains('text-right') || 
             el.classList.contains('block') && el.classList.contains('text-right');
    });
    
    expect(isRightAligned).toBeTruthy();
  }
  
  // Test input alignment
  const inputs = page.locator('input');
  for (let i = 0; i < Math.min(await inputs.count(), 5); i++) {
    const input = inputs.nth(i);
    const isRtlInput = await input.evaluate((el: HTMLElement) => {
      return el.dir === 'rtl' || 
             el.getAttribute('dir') === 'rtl' || 
             el.classList.contains('text-right');
    });
    
    expect(isRtlInput).toBeTruthy();
  }
}

/**
 * Tests if Hebrew date format (DD.MM.YYYY) is used
 */
export async function verifyHebrewDateFormat(textContent: string | null): Promise<boolean> {
  if (!textContent) return false;
  
  // Match Hebrew date format patterns
  return /\d{2}[.\\/]\d{2}[.\\/]\d{4}/.test(textContent) || // DD.MM.YYYY
         /\d{1,2}\s+[א-ת]+\s+\d{4}/.test(textContent); // DD Month YYYY in Hebrew
}

/**
 * Tests calendar for RTL layout
 */
export async function testRtlCalendar(page: Page): Promise<void> {
  const calendar = page.locator('.calendar');
  
  // Check for RTL class or attribute
  const hasRtlProperty = await calendar.evaluate((el: HTMLElement) => {
    return el.classList.contains('rtl') || el.dir === 'rtl';
  });
  
  expect(hasRtlProperty).toBeTruthy();
  
  // Check that day headers are right-aligned
  const dayHeaders = page.locator('.head_cell.text-right');
  expect(await dayHeaders.count()).toBeGreaterThan(0);
  
  // Check navigation button order
  const prevButton = page.locator('.nav_button_previous.order-3');
  const nextButton = page.locator('.nav_button_next.order-1');
  
  await expect(prevButton).toBeVisible();
  await expect(nextButton).toBeVisible();
} 