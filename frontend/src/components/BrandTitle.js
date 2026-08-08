import { PROJECT_SHORT, PROJECT_TITLE, PROJECT_TITLE_LINES, PROJECT_TAGLINE } from '../constants/brand';

/**
 * variant:
 * - compact: short brand for sidebar / tight nav
 * - nav: short + tiny full title
 * - hero: stacked full title lines (landing)
 * - auth: stacked title for login visual
 */
export default function BrandTitle({
  variant = 'compact',
  light = false,
  showTagline = false,
  tagline,
}) {
  const compactTag = tagline || (showTagline ? PROJECT_TAGLINE : 'Geo file protection');

  if (variant === 'hero' || variant === 'auth') {
    return (
      <div className={`brand-stack brand-stack-${variant} ${light ? 'is-light' : ''}`}>
        {PROJECT_TITLE_LINES.map((line) => (
          <span key={line} className="brand-stack-line">
            {line}
          </span>
        ))}
      </div>
    );
  }

  if (variant === 'nav') {
    return (
      <div className={`brand-copy brand-copy-nav ${light ? 'is-light' : ''}`}>
        <strong className="brand-short">{PROJECT_SHORT}</strong>
        <span className="brand-full" title={PROJECT_TITLE}>{PROJECT_TITLE}</span>
        {showTagline && <span className="brand-tag">{PROJECT_TAGLINE}</span>}
      </div>
    );
  }

  return (
    <div className={`brand-copy brand-copy-compact ${light ? 'is-light' : ''}`}>
      <strong className="brand-short">{PROJECT_SHORT}</strong>
      <span className="brand-tag">{compactTag}</span>
    </div>
  );
}
