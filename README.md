# Invoice Nudger - Hebrew RTL SaaS Application

Invoice Nudger is a comprehensive SaaS application designed for freelancers to manage and track invoices. The application is built with RTL (Right-to-Left) support for Hebrew language.

## Features

- Complete RTL interface with Hebrew language support
- Authentication (Login/Signup/Reset Password)
- Onboarding wizard
- Dashboard with summary cards and charts
- Client management
- Invoice creation and tracking
- Email reminders
- Settings and customization

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS with CSS variables
- **Animation**: Framer Motion
- **Accessibility**: WCAG AA compliant
- **Charts**: Recharts
- **UI Components**: Radix UI + shadcn/ui

## Getting Started

### Setup Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## CSS Variables

The application uses CSS variables for theming. You can override these variables in your own CSS file or in the `:root` selector in `globals.css`.

Example:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  /* Add other color variables here */
}
```

## RTL Support

The application is built with RTL support by default. The `dir="rtl"` attribute is set on the `html` element in the root layout. All components are designed with RTL in mind, including:

- Flex directions using `flex-row-reverse`
- Margin and padding adjustments
- Text alignment
- Icon flipping when necessary

## Reusable Components

The application includes the following reusable components:

- **Card**: For displaying content in a contained box
- **Table**: For displaying tabular data
- **Modal/Sheet**: For displaying additional content in an overlay
- **EmptyState**: For displaying when there's no data
- **Money**: For formatting currency values in Hebrew locale
- **HebrewDate**: For formatting dates in Hebrew locale
- **Skeleton**: For loading states

## Accessibility

The application follows WCAG AA standards:

- Proper color contrast
- Keyboard navigation support
- Focus indicators
- ARIA labels
- Semantic HTML

## Browser Support

The application is tested on the latest versions of:

- Chrome
- Firefox
- Safari
- Edge

## RTL Support and Testing

This application fully supports Right-to-Left (RTL) languages, particularly Hebrew (he-IL). We've implemented a comprehensive testing suite to ensure proper RTL layout throughout the application.

### RTL Features

- Full Hebrew (RTL) support
- ILS (₪) currency formatting
- Hebrew date format (DD.MM.YYYY)
- Proper text alignment and element directionality
- RTL-friendly layout for icons, buttons, and forms

### Setting Up RTL Tests

We use Playwright for automated RTL UI testing. To set up and run the tests:

```bash
# One-step setup (installs dependencies, Playwright browsers, and creates required directories)
npm run test:rtl:setup
```

### Running RTL Tests

After setup, you can run the tests with these commands:

```bash
# Run all RTL tests
npm run test:rtl

# Run RTL tests with UI
npm run test:rtl:ui

# Run visual regression tests
npm run test:rtl:visual

# Run health check tests
npm run test:rtl:health

# Generate HTML report
npm run test:rtl:report
```

For more information about the RTL testing suite, see the [tests/README.md](./tests/README.md) file.

## License

This project is licensed under the MIT License.