"use client";

import { Document, Image, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";

const MM = 72 / 25.4;
/** CR80 portrait (matches uploaded template orientation). */
const CARD_W = 54 * MM;
const CARD_H = 85.6 * MM;

const styles = StyleSheet.create({
  page: {
    position: "relative",
    width: CARD_W,
    height: CARD_H,
    backgroundColor: "#FFFFFF",
  },
  background: {
    position: "absolute",
    top: 0,
    left: 0,
    width: CARD_W,
    height: CARD_H,
    objectFit: "cover",
  },
  photoRing: {
    position: "absolute",
    top: 18 * MM,
    left: (54 * MM - 28 * MM) / 2,
    width: 28 * MM,
    height: 28 * MM,
    borderRadius: 14 * MM,
    borderWidth: 1.2,
    borderColor: "#D4AF37",
    overflow: "hidden",
    backgroundColor: "#5C0A1A",
  },
  photo: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  textBlock: {
    position: "absolute",
    top: 50 * MM,
    left: 5 * MM,
    right: 5 * MM,
    alignItems: "center",
  },
  company: {
    fontSize: 7,
    color: "#8B1A1A",
    marginBottom: 3,
    textAlign: "center",
  },
  name: {
    fontSize: 11,
    fontWeight: 700,
    color: "#141820",
    marginBottom: 2,
    textAlign: "center",
  },
  code: {
    fontSize: 8,
    marginBottom: 2,
    textAlign: "center",
    color: "#334155",
  },
  line: {
    fontSize: 7,
    color: "#475569",
    marginTop: 1,
    textAlign: "center",
  },
  qrBox: {
    position: "absolute",
    right: 4 * MM,
    bottom: 5 * MM,
    width: 14 * MM,
    height: 14 * MM,
    backgroundColor: "#FFFFFF",
    padding: 1,
  },
  qrImage: {
    width: "100%",
    height: "100%",
    objectFit: "contain",
  },
});

export type IdCardPdfLayout = {
  show_job?: boolean;
  show_shop?: boolean;
  show_phone?: boolean;
};

export type IdCardPdfInput = {
  name: string;
  code: string;
  job: string;
  shop: string;
  phone: string;
  /** Optional text under photo; leave empty when logo is baked into the artwork. */
  company: string;
  photoDataUrl: string | null;
  /** Single-side artwork (R2 or default public template). */
  backgroundDataUrl: string | null;
  qrDataUrl: string | null;
  filename: string;
  layout?: IdCardPdfLayout;
};

function IdCardDocument({ card }: { card: IdCardPdfInput }) {
  const layout = {
    show_job: card.layout?.show_job !== false,
    show_shop: card.layout?.show_shop !== false,
    show_phone: card.layout?.show_phone !== false,
  };
  const company = card.company.trim();

  return (
    <Document>
      <Page size={[CARD_W, CARD_H]} style={styles.page}>
        {card.backgroundDataUrl ? (
          <Image src={card.backgroundDataUrl} style={styles.background} />
        ) : null}
        <View style={styles.photoRing}>
          {card.photoDataUrl ? <Image src={card.photoDataUrl} style={styles.photo} /> : null}
        </View>
        <View style={styles.textBlock}>
          {company ? <Text style={styles.company}>{company}</Text> : null}
          <Text style={styles.name}>{card.name}</Text>
          <Text style={styles.code}>{card.code}</Text>
          {layout.show_job && card.job ? <Text style={styles.line}>{card.job}</Text> : null}
          {layout.show_shop && card.shop ? <Text style={styles.line}>{card.shop}</Text> : null}
          {layout.show_phone && card.phone ? <Text style={styles.line}>{card.phone}</Text> : null}
        </View>
        {card.qrDataUrl ? (
          <View style={styles.qrBox}>
            <Image src={card.qrDataUrl} style={styles.qrImage} />
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

export async function downloadIdCardPdf(card: IdCardPdfInput): Promise<void> {
  const blob = await pdf(<IdCardDocument card={card} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${card.filename}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Load a same-origin or R2 view URL into a data URL for PDF embedding. */
export async function urlToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Minimal QR via public API (employee code / deep link text). */
export async function qrDataUrlForText(text: string): Promise<string | null> {
  const value = text.trim() || "—";
  const api = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=${encodeURIComponent(value)}`;
  return urlToDataUrl(api);
}
