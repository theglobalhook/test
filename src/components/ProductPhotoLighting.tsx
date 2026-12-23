/**
 * Display the catalogue's warm studio paper in neutral grey. Its luminance
 * carries the original lighting, including the contact shadow under each stem.
 */
export default function ProductPhotoLighting() {
  return (
    <>
      <style>{`
        img[src^="/images/products/"] {
          filter: url("#tgh-product-paper");
        }
        .gifting-art img[src^="/images/products/"] {
          mix-blend-mode: normal;
        }
      `}</style>
      <svg
        aria-hidden="true"
        focusable="false"
        width="0"
        height="0"
        style={{ position: "absolute", pointerEvents: "none" }}
      >
        <defs>
          <filter
            id="tgh-product-paper"
            x="0%" y="0%" width="100%" height="100%"
            colorInterpolationFilters="sRGB"
          >
            {/* The three channels flag strong warm, green, or cool tones.
                The soft thresholds keep colour transitions smooth at petal edges. */}
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="8 0 -8 0 -.72
                      -5 10 -5 0 -.28
                      0 -9 9 0 -.16
                      0 0 0 1 0"
              result="petalColour"
            />
            <feColorMatrix
              in="petalColour"
              type="matrix"
              values="0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      -1 -1 -1 1 0"
              result="paperMask"
            />
            <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="greyPaper" />
            <feComposite in="greyPaper" in2="paperMask" operator="in" />
            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode />
            </feMerge>
          </filter>
        </defs>
      </svg>
    </>
  );
}
