# PWA Instructions

Reusable illustrated and text guides for installing web apps, with a framework-free core and optional React components.

```sh
npm install pwa-instructions
```

```jsx
import { InstallInstructions } from 'pwa-instructions/react';

<InstallInstructions siteUrl="https://your-domain.com" />
```

[API and localization](docs/api.md) · [Live example](https://www.snowmonkey.co.uk/pwa-instructions/) · [Guide coverage and references](docs/guide-coverage.md) · [Authoring guides](docs/authoring-guides.md)

<img src="guides/ios/safari/iphone/layout-1/install.svg" width="280" alt="Four illustrated steps for iPhone Safari: open the Page Menu, tap Share, tap View More, then tap Add to Home Screen." />

The package has no runtime dependencies; React is an optional peer dependency. Detection is a best-effort hint, so provide a manual choice. Android and Windows guides are documentation drafts without verified device versions. The published package includes 38 opt-in translations.

## Development

Requires Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

See [development and CI](docs/development.md) for checks and [releasing](docs/releasing.md) for publication. The example is published by hand from `main` to [the Snowmonkey site](https://www.snowmonkey.co.uk/pwa-instructions/); see [deployment](docs/deployment.md).

## License

Project code, authored instructions and SVG artwork are available under the [MIT License](LICENSE). Source screenshots are reference material and may contain third-party content.
