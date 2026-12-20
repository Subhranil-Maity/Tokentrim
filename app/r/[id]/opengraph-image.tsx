import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { formatMonthlyUsd, formatUsd, getSiteHostname } from "@/lib/format";
import { getPublicReport } from "@/lib/report";

export const alt = "Tokentrim LLM cost optimization report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const fontRegularPromise = readFile(
  join(process.cwd(), "assets/Inter-Regular.ttf")
);
const fontBoldPromise = readFile(join(process.cwd(), "assets/Inter-Bold.ttf"));

const BG = "#0B0F19";
const SURFACE = "#131A2B";
const BORDER = "#243047";
const TEXT = "#F8FAFC";
const MUTED = "#94A3B8";
const ACCENT = "#34D399";
const ACCENT_BG = "rgba(52, 211, 153, 0.14)";
const ACCENT_BORDER = "rgba(52, 211, 153, 0.35)";

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

async function getFonts() {
  const [regular, bold] = await Promise.all([
    fontRegularPromise,
    fontBoldPromise,
  ]);
  return [
    {
      name: "TokentrimSans",
      data: regular,
      style: "normal" as const,
      weight: 400 as const,
    },
    {
      name: "TokentrimSans",
      data: bold,
      style: "normal" as const,
      weight: 700 as const,
    },
  ];
}

function renderNotFoundCard(hostname: string) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: BG,
        color: TEXT,
        padding: "56px 64px",
        fontFamily: "TokentrimSans",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "4px",
              backgroundColor: ACCENT,
            }}
          />
          <span
            style={{
              fontSize: "28px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            Tokentrim
          </span>
        </div>
        <span style={{ fontSize: "20px", color: MUTED }}>
          LLM Cost Optimization
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "20px",
        }}
      >
        <div
          style={{
            fontSize: "68px",
            fontWeight: 700,
            letterSpacing: "-0.03em",
            textAlign: "center",
            color: TEXT,
          }}
        >
          Trim your LLM bill
        </div>
        <div
          style={{
            fontSize: "28px",
            color: MUTED,
            textAlign: "center",
          }}
        >
          Deterministic model right-sizing, caching, batching &amp; routing
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${BORDER}`,
          paddingTop: "24px",
          fontSize: "22px",
          color: MUTED,
        }}
      >
        <span>Run yours free at {hostname}</span>
        <span style={{ color: ACCENT, fontWeight: 700 }}>No signup needed</span>
      </div>
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const hostname = getSiteHostname();
  let fonts;
  try {
    fonts = await getFonts();
  } catch (err) {
    console.error("[opengraph-image] Failed to load fonts:", err);
    return new ImageResponse(renderNotFoundCard(hostname), {
      ...size,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60",
      },
    });
  }

  let report = null;
  try {
    const { id } = await params;
    report = await getPublicReport(id);
  } catch (err) {
    console.error("[opengraph-image] Failed to load report:", err);
    report = null;
  }

  if (!report) {
    return new ImageResponse(renderNotFoundCard(hostname), {
      ...size,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60",
      },
    });
  }

  const isEfficient = report.savingsTier === "efficient";
  const savingsPct = Math.round(report.totalSavingsPct);
  const topLevers = report.topLevers.slice(0, 2);
  const modelSwitches = report.lines
    .filter(
      (line) => line.currentModel.displayName !== line.recommendedModel.displayName
    )
    .slice(0, 2);
  const fallbackModels =
    modelSwitches.length > 0 ? modelSwitches : report.lines.slice(0, 2);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: BG,
          color: TEXT,
          padding: "48px 64px",
          fontFamily: "TokentrimSans",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "4px",
                backgroundColor: ACCENT,
              }}
            />
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              Tokentrim
            </span>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "19px",
              color: MUTED,
              backgroundColor: SURFACE,
              border: `1px solid ${BORDER}`,
              borderRadius: "999px",
              padding: "8px 18px",
            }}
          >
            LLM Cost Snapshot
          </div>
        </div>

        {/* Main 2-column row: savings + % on left, Before / After on right */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "40px",
          }}
        >
          {/* Left: Annual savings + percentage */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "14px",
            }}
          >
            {isEfficient ? (
              <div
                style={{
                  fontSize: "72px",
                  fontWeight: 700,
                  letterSpacing: "-0.03em",
                  color: ACCENT,
                  lineHeight: 1.05,
                }}
              >
                Already efficient
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "14px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "84px",
                      fontWeight: 700,
                      letterSpacing: "-0.04em",
                      color: ACCENT,
                      lineHeight: 1,
                    }}
                  >
                    {formatUsd(report.annualSavings)}
                  </span>
                  <span
                    style={{
                      fontSize: "34px",
                      fontWeight: 400,
                      color: MUTED,
                      lineHeight: 1,
                    }}
                  >
                    / year
                  </span>
                </div>

                {savingsPct > 0 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        backgroundColor: ACCENT_BG,
                        border: `1px solid ${ACCENT_BORDER}`,
                        borderRadius: "999px",
                        padding: "8px 20px",
                        fontSize: "26px",
                        fontWeight: 700,
                        color: ACCENT,
                      }}
                    >
                      <span>{savingsPct}% saved</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                fontSize: "24px",
                color: MUTED,
              }}
            >
              {isEfficient
                ? "no major LLM cost savings found"
                : "saved on LLM costs"}
            </div>
          </div>

          {/* Right: Before / After card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "360px",
              backgroundColor: SURFACE,
              border: `1px solid ${BORDER}`,
              borderRadius: "20px",
              padding: "28px 32px",
              gap: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <span
                style={{
                  fontSize: "16px",
                  color: MUTED,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 700,
                }}
              >
                Before
              </span>
              <span
                style={{
                  fontSize: "40px",
                  fontWeight: 400,
                  color: MUTED,
                  letterSpacing: "-0.02em",
                }}
              >
                {formatMonthlyUsd(report.currentMonthly)}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: "1px",
                  backgroundColor: BORDER,
                }}
              />
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: ACCENT,
                }}
              >
                &darr;
              </span>
              <div
                style={{
                  flex: 1,
                  height: "1px",
                  backgroundColor: BORDER,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <span
                style={{
                  fontSize: "16px",
                  color: ACCENT,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 700,
                }}
              >
                After
              </span>
              <span
                style={{
                  fontSize: "44px",
                  fontWeight: 700,
                  color: TEXT,
                  letterSpacing: "-0.02em",
                }}
              >
                {formatMonthlyUsd(report.optimisedMonthly)}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom pills & model swaps */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          {!isEfficient && topLevers.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: "14px",
                flexWrap: "wrap",
              }}
            >
              {topLevers.map((lever) => (
                <div
                  key={lever.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    backgroundColor: ACCENT_BG,
                    border: `1px solid ${ACCENT_BORDER}`,
                    borderRadius: "999px",
                    padding: "10px 20px",
                    fontSize: "21px",
                  }}
                >
                  <span style={{ color: TEXT, fontWeight: 400 }}>
                    {lever.label}
                  </span>
                  <span style={{ color: ACCENT, fontWeight: 700 }}>
                    {formatMonthlyUsd(lever.monthlySavingsUsd)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {fallbackModels.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: "24px",
                fontSize: "19px",
                color: MUTED,
              }}
            >
              {fallbackModels.map((line, idx) => (
                <div
                  key={`${line.label}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>{truncate(line.currentModel.displayName, 22)}</span>
                  <span style={{ color: ACCENT }}>&rarr;</span>
                  <span style={{ color: TEXT }}>
                    {truncate(line.recommendedModel.displayName, 22)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: `1px solid ${BORDER}`,
              paddingTop: "18px",
              fontSize: "20px",
              color: MUTED,
            }}
          >
            <span>Run yours free at {hostname}</span>
            <span style={{ color: TEXT, fontSize: "18px" }}>
              {report.pricingVersion}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    }
  );
}
