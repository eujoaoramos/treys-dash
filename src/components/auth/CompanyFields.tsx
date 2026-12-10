"use client";

import { motion } from "motion/react";
import { Building2, User } from "lucide-react";
import { Field, useRise } from "@/components/ui/smoke-login";
import { formatDocument, formatPhone } from "@/lib/documents";
import { cn } from "@/lib/utils";

export type CompanyData = {
  personType: "pf" | "pj";
  name: string;
  phone: string;
  document: string;
  companyName: string;
  tradeName: string;
  segment: string;
};

export const emptyCompany: CompanyData = {
  personType: "pj",
  name: "",
  phone: "",
  document: "",
  companyName: "",
  tradeName: "",
  segment: "",
};

/** Dados de quem está pedindo acesso: PF ou PJ, documento, empresa e contato. */
export function CompanyFields({
  value,
  onChange,
  startIndex = 0,
}: {
  value: CompanyData;
  onChange: (v: CompanyData) => void;
  startIndex?: number;
}) {
  const rise = useRise();
  const set = (patch: Partial<CompanyData>) => onChange({ ...value, ...patch });
  const pj = value.personType === "pj";

  return (
    <>
      <motion.div {...rise(startIndex)}>
        <span className="text-[13px] font-medium text-[var(--ink)]">Tipo de cadastro</span>
        <div role="radiogroup" aria-label="Tipo de cadastro" className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              { id: "pj", label: "Pessoa jurídica", sub: "Tenho CNPJ", Icon: Building2 },
              { id: "pf", label: "Pessoa física", sub: "Uso meu CPF", Icon: User },
            ] as const
          ).map(({ id, label, sub, Icon }) => {
            const active = value.personType === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set({ personType: id, document: "" })}
                className={cn(
                  "flex items-center gap-3 rounded-[14px] border px-3 py-3 text-left transition-[border-color,background-color,box-shadow] duration-300",
                  active
                    ? "border-[var(--accent)] bg-[var(--field)] shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_14%,transparent)]"
                    : "border-[var(--line)] bg-[var(--field)] hover:border-[var(--muted)]",
                )}
              >
                <Icon className={cn("size-[18px] shrink-0", active ? "text-[var(--accent)]" : "text-[var(--muted)]")} />
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium leading-tight">{label}</span>
                  <span className="block text-[12px] text-[var(--muted)]">{sub}</span>
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <motion.div {...rise(startIndex + 1)}>
        <Field
          label={pj ? "CNPJ" : "CPF"}
          id="document"
          name="document"
          inputMode="numeric"
          required
          placeholder={pj ? "00.000.000/0000-00" : "000.000.000-00"}
          value={value.document}
          onChange={(e) => set({ document: formatDocument(value.personType, e.target.value) })}
        />
      </motion.div>

      <motion.div {...rise(startIndex + 2)}>
        <Field
          label={pj ? "Razão social" : "Nome do negócio"}
          id="companyName"
          name="companyName"
          required
          autoComplete="organization"
          placeholder={pj ? "Empresa Exemplo Ltda" : "Ex.: Studio Ana Lima"}
          value={value.companyName}
          onChange={(e) => set({ companyName: e.target.value })}
        />
      </motion.div>

      {pj && (
        <motion.div {...rise(startIndex + 3)}>
          <Field
            label="Nome fantasia (opcional)"
            id="tradeName"
            name="tradeName"
            placeholder="Como sua marca é conhecida"
            value={value.tradeName}
            onChange={(e) => set({ tradeName: e.target.value })}
          />
        </motion.div>
      )}

      <motion.div {...rise(startIndex + 4)}>
        <Field
          label="Seu nome"
          id="name"
          name="name"
          required
          autoComplete="name"
          placeholder="Nome e sobrenome"
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
        />
      </motion.div>

      <motion.div {...rise(startIndex + 5)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="WhatsApp"
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel-national"
          placeholder="(47) 99999-0000"
          value={value.phone}
          onChange={(e) => set({ phone: formatPhone(e.target.value) })}
        />
        <Field
          label="Segmento (opcional)"
          id="segment"
          name="segment"
          placeholder="Ex.: Imobiliária"
          value={value.segment}
          onChange={(e) => set({ segment: e.target.value })}
        />
      </motion.div>
    </>
  );
}
