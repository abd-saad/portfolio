import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

// eslint-config-next 16 ships native flat configs, so we consume them
// directly instead of translating legacy configs through FlatCompat.
const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // These files show images whose address comes from the CMS: any https
    // host, a short-lived signed link, or a data URL for a diagram. next/image
    // only loads from hosts listed in next.config.ts, so it cannot be used here.
    files: [
      'src/components/ui/MarkdownContent.tsx',
      'src/components/solutions/DiagramFigure.tsx',
      'src/components/solutions/SolutionSectionContent.tsx',
      'src/app/blog/[[]slug]/page.tsx',
      'src/app/solutions/[[]slug]/page.tsx',
    ],
    rules: { '@next/next/no-img-element': 'off' },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'],
  },
]

export default eslintConfig
