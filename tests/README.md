# RTL UI Testing

This directory contains automated tests for validating Right-to-Left (RTL) UI elements across the application.

## Test Files Overview

1. **rtl-ui.test.ts** - Main functional tests for RTL UI elements
2. **rtl-ui-visual.test.ts** - Visual regression tests for RTL layouts
3. **rtl-helper-usage.test.ts** - Examples showing how to use the RTL helper utilities
4. **rtl-comprehensive.test.ts** - Comprehensive health check for RTL compliance
5. **utils/rtl-helpers.ts** - Reusable utility functions for RTL testing

## RTL Tests Coverage

The test suite checks:

1. **Proper RTL directionality** - Verifies that pages have `dir="rtl"` attribute
2. **Table alignment** - Ensures tables, headers, and cells are right-aligned
3. **Form field alignment** - Checks input fields and labels are right-aligned
4. **Button icon placement** - Verifies icons in buttons are properly positioned for RTL
5. **Calendar layout** - Tests calendar navigation buttons and day names alignment
6. **Search field layout** - Validates search icon placement and input alignment
7. **Dropdown direction** - Checks dropdown menus open in the correct direction
8. **Hebrew date format** - Verifies dates follow the Hebrew format (DD.MM.YYYY)
9. **Checkbox alignment** - Tests checkbox placement in tables
10. **Visual regression** - Captures screenshots to detect layout changes

## Getting Started

The easiest way to set up the RTL testing environment is to use our setup script:

```bash
# Run the setup script
npm run test:rtl:setup
```

This script will:
- Install necessary dependencies
- Install Playwright browsers
- Create required directories
- Generate initial screenshots for visual regression testing

## Running the Tests

To run the RTL UI tests:

```bash
# Run all RTL tests
npm run test:rtl

# Run just functional tests
npm run test:rtl:ui

# Run just visual tests
npm run test:rtl:visual

# Run health check tests
npm run test:rtl:health

# Generate HTML report
npm run test:rtl:report
```

## Using RTL Helper Utilities

The `utils/rtl-helpers.ts` file provides reusable functions for testing RTL elements:

```typescript
// Test basic RTL properties of a page
await testRtlPage(page, '/clients');

// Verify if an element has RTL properties
const hasRtl = await verifyRtlElement(button);

// Test if a button has proper RTL icon placement
await verifyRtlButton(addButton);

// Test form fields for RTL compliance
await testRtlForm(page);

// Check if a text is in Hebrew date format
const isHebrewFormat = verifyHebrewDateFormat(dateText);

// Test calendar for RTL layout
await testRtlCalendar(page);
```

See `rtl-helper-usage.test.ts` for more detailed examples.

## Customizing the Tests

The tests are designed to be generic and applicable to any page with RTL support. To add more pages to test:

1. Add the page path to the `PAGES_TO_TEST` array at the beginning of the test file
2. If the page has specific RTL elements (tables, forms, etc.), add it to the relevant test sections

## Troubleshooting

If tests are failing:

1. Check if the specified CSS selectors match your components
2. Verify the page has `dir="rtl"` attribute on the main container
3. For components with icons, ensure they have `flex-row-reverse` class or proper margin settings
4. Ensure text elements have `text-right` class

## CI Integration

These tests are suitable for continuous integration pipelines. The GitHub workflow at `.github/workflows/playwright.yml` runs these tests automatically on push and pull requests. 