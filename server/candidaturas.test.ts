import { describe, expect, it } from "vitest";
import { codeMatchesHash, EMAIL_CODE_TTL_MS, generateTrackingCode, hashTrackingCode, parsePhotoDataUrl, validateCurriculumPdfBytes } from "./candidaturas";

describe("candidaturas security helpers", () => {
  it("expira o código de verificação após cinco minutos", () => {
    expect(EMAIL_CODE_TTL_MS).toBe(5 * 60 * 1000);
  });

  it("gera códigos aleatórios no formato LB- seguido de 80 bits hexadecimais", () => {
    const first = generateTrackingCode();
    const second = generateTrackingCode();

    expect(first).toMatch(/^LB-[A-F0-9]{20}$/);
    expect(second).toMatch(/^LB-[A-F0-9]{20}$/);
    expect(first).not.toBe(second);
  });

  it("permite validar o código sem guardar o código original na coluna codigo", () => {
    const code = "LB-0123456789ABCDEF0123";
    const storedHash = hashTrackingCode(code);

    expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(storedHash).not.toContain(code);
    expect(codeMatchesHash(code.toLowerCase(), storedHash)).toBe(true);
    expect(codeMatchesHash("LB-0123456789ABCDEF0124", storedHash)).toBe(false);
  });

  it("aceita uma imagem PNG cujo conteúdo corresponde ao tipo declarado", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const photo = parsePhotoDataUrl(`data:image/png;base64,${pngHeader.toString("base64")}`);

    expect(photo.mimeType).toBe("image/png");
    expect(photo.extension).toBe("png");
    expect(photo.bytes).toEqual(pngHeader);
  });

  it("rejeita conteúdo que não corresponde ao MIME declarado", () => {
    const fakeJpeg = Buffer.from("not-a-jpeg", "utf8");
    expect(() => parsePhotoDataUrl(`data:image/jpeg;base64,${fakeJpeg.toString("base64")}`)).toThrow(/conteúdo do ficheiro/i);
  });

  it("aceita um ficheiro cujo cabeçalho identifica um PDF", () => {
    expect(() => validateCurriculumPdfBytes(Buffer.from("%PDF-1.7\nconteúdo", "ascii"))).not.toThrow();
  });

  it("rejeita formatos que não são PDF e PDFs acima de 5 MB", () => {
    expect(() => validateCurriculumPdfBytes(Buffer.from("não é um PDF", "utf8"))).toThrow("Só é permitido ficheiro PDF.");
    expect(() => validateCurriculumPdfBytes(Buffer.alloc(5 * 1024 * 1024 + 1, 0x25))).toThrow("O currículo PDF não pode exceder 5 MB.");
  });
});
