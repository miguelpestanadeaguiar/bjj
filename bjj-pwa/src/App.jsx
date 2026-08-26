import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus, X, Check, Clock, Search, Users, DollarSign,
  ChevronLeft, ChevronRight, Trash2, Pencil, ShoppingBag,
  AlertCircle, LayoutGrid, UserPlus, Receipt, ClipboardCheck,
  CalendarDays, ListChecks
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Tokens & constantes                                                 */
/* ------------------------------------------------------------------ */

const INK = "#16181A";        // fundo tatame
const PANEL = "#1F2225";      // superfície
const PANEL_2 = "#262A2D";    // superfície elevada
const LINE = "#33383C";       // linha/hairline
const TEXT = "#EDEDE9";       // texto principal (giz)
const MUTED = "#9BA0A3";      // texto secundário
const GOLD = "#D4A24C";       // accent principal (linha dourada de faixa preta)
const GOLD_DIM = "#8A6C33";
const RED = "#B5432E";        // alerta / pendente
const GREEN = "#5C8A5C";      // pago / ok

/* Faixas por categoria, conforme a tabela oficial IBJJF (idades mínimas e
   hierarquia). Infantil e Infanto-juvenil seguem a escala de cores kids
   (cada cor tem 3 níveis: base e branca / base sólida / base e preta) até a
   transição para faixa adulta, e "Mestre" cobre as faixas corais (graus 7-9). */
const BELT_TIERS = {
  infantil: [
    { id: "cinza_branca", label: "Cinza e Branca", base: "#9CA3A6", bar: "#F2EFE6", text: "#16181A", idadeMinima: 4, maxGraus: 4 },
    { id: "cinza", label: "Cinza", base: "#9CA3A6", bar: null, text: "#16181A", idadeMinima: 4, maxGraus: 4 },
    { id: "cinza_preta", label: "Cinza e Preta", base: "#9CA3A6", bar: "#0E0E0E", text: "#16181A", idadeMinima: 4, maxGraus: 4 },
  ],
  infantojuvenil: [
    { id: "amarela_branca", label: "Amarela e Branca", base: "#E8C547", bar: "#F2EFE6", text: "#16181A", idadeMinima: 7, maxGraus: 4 },
    { id: "amarela", label: "Amarela", base: "#E8C547", bar: null, text: "#16181A", idadeMinima: 7, maxGraus: 4 },
    { id: "amarela_preta", label: "Amarela e Preta", base: "#E8C547", bar: "#0E0E0E", text: "#16181A", idadeMinima: 7, maxGraus: 4 },
    { id: "laranja_branca", label: "Laranja e Branca", base: "#E0793B", bar: "#F2EFE6", text: "#16181A", idadeMinima: 10, maxGraus: 4 },
    { id: "laranja", label: "Laranja", base: "#E0793B", bar: null, text: "#16181A", idadeMinima: 10, maxGraus: 4 },
    { id: "laranja_preta", label: "Laranja e Preta", base: "#E0793B", bar: "#0E0E0E", text: "#16181A", idadeMinima: 10, maxGraus: 4 },
    { id: "verde_branca", label: "Verde e Branca", base: "#3F7D4A", bar: "#F2EFE6", text: "#FFFFFF", idadeMinima: 13, maxGraus: 4 },
    { id: "verde", label: "Verde", base: "#3F7D4A", bar: null, text: "#FFFFFF", idadeMinima: 13, maxGraus: 4 },
    { id: "verde_preta", label: "Verde e Preta", base: "#3F7D4A", bar: "#0E0E0E", text: "#FFFFFF", idadeMinima: 13, maxGraus: 4 },
  ],
  adulto: [
    { id: "branca", label: "Branca", base: "#F2EFE6", bar: null, text: "#16181A", idadeMinima: 4, maxGraus: 4 },
    { id: "azul", label: "Azul", base: "#255FB0", bar: null, text: "#FFFFFF", idadeMinima: 16, maxGraus: 4 },
    { id: "roxa", label: "Roxa", base: "#5F3B8C", bar: null, text: "#FFFFFF", idadeMinima: 16, maxGraus: 4 },
    { id: "marrom", label: "Marrom", base: "#5A3A22", bar: null, text: "#FFFFFF", idadeMinima: 18, maxGraus: 4 },
    { id: "preta", label: "Preta", base: "#0E0E0E", bar: null, text: GOLD, idadeMinima: 19, maxGraus: 6 },
  ],
  mestre: [
    { id: "vermelha_preta", label: "Vermelha e Preta (7º grau)", base: "#B5432E", bar: "#0E0E0E", text: "#FFFFFF", idadeMinima: 50, maxGraus: 0 },
    { id: "vermelha_branca", label: "Vermelha e Branca (8º grau)", base: "#B5432E", bar: "#F2EFE6", text: "#FFFFFF", idadeMinima: 57, maxGraus: 0 },
    { id: "vermelha", label: "Vermelha (9º/10º grau)", base: "#B5432E", bar: null, text: "#FFFFFF", idadeMinima: 67, maxGraus: 0 },
  ],
};

const CATEGORIA_LABELS = {
  infantil: "Infantil",
  infantojuvenil: "Infantojuvenil",
  adulto: "Adulto",
  mestre: "Mestre (faixa coral)",
};
const CATEGORIA_ORDER = ["infantil", "infantojuvenil", "adulto", "mestre"];

// Mapa achatado id -> dados da faixa, para exibição independente da categoria
const ALL_BELTS = Object.values(BELT_TIERS).flat().reduce((acc, b) => {
  acc[b.id] = b;
  return acc;
}, {});

const getBelt = (faixaId) => ALL_BELTS[faixaId] || BELT_TIERS.adulto[0];

// Mapa id da faixa -> categoria (infantil/infantojuvenil/adulto/mestre), usado
// para preencher "categoria" automaticamente ao escolher a faixa.
const BELT_CATEGORY_OF = Object.entries(BELT_TIERS).reduce((acc, [cat, arr]) => {
  arr.forEach((b) => { acc[b.id] = cat; });
  return acc;
}, {});

const calcAge = (birthIso) => {
  if (!birthIso) return null;
  const [y, m, d] = birthIso.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - y;
  const notYetBirthday = today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d);
  if (notYetBirthday) age--;
  return age;
};

const CHARGE_TYPES = ["Graduação", "Kimono", "Rash Guard", "Boné", "Outro"];

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/* ------------------------------------------------------------------ */
/* Grade de horários — Jiu-Jitsu                                       */
/* ------------------------------------------------------------------ */

// getDay(): 0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado
const WEEKDAY_NAMES = [
  "Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
  "Quinta-feira", "Sexta-feira", "Sábado",
];

const CLASS_SCHEDULE = [
  // Segundas e quartas
  { id: "seg-qua-1030", days: [1, 3], time: "10:30", modalidade: "Kimono", turma: "Adulto" },
  { id: "seg-qua-1600", days: [1, 3], time: "16:00", modalidade: "No-Gi", turma: "" },
  { id: "seg-qua-1800", days: [1, 3], time: "18:00", modalidade: "Kimono", turma: "Adulto — Iniciantes e Avançados" },
  { id: "seg-qua-1920", days: [1, 3], time: "19:20", modalidade: "Kimono", turma: "Infantojuvenil" },
  { id: "seg-qua-2020", days: [1, 3], time: "20:20", modalidade: "Kimono", turma: "Adulto" },
  // Terças e quintas
  { id: "ter-qui-0700", days: [2, 4], time: "07:00", modalidade: "Kimono", turma: "Adulto" },
  { id: "ter-qui-1200", days: [2, 4], time: "12:00", modalidade: "Kimono", turma: "Adulto" },
  { id: "ter-qui-1800", days: [2, 4], time: "18:00", modalidade: "No-Gi", turma: "Adulto — Iniciantes e Avançados" },
  { id: "ter-qui-1920-nogi", days: [2, 4], time: "19:20", modalidade: "No-Gi", turma: "Infantojuvenil" },
  { id: "ter-qui-1920-kids", days: [2, 4], time: "19:20", modalidade: "Kimono", turma: "Infantil 1 & 2" },
  { id: "ter-qui-2020", days: [2, 4], time: "20:20", modalidade: "Kimono", turma: "Adulto" },
  // Sexta-feira
  { id: "sex-1030", days: [5], time: "10:30", modalidade: "Kimono", turma: "Adulto" },
  { id: "sex-1600", days: [5], time: "16:00", modalidade: "No-Gi", turma: "" },
  { id: "sex-1830", days: [5], time: "18:30", modalidade: "Kimono", turma: "Adulto — Iniciantes e Avançados" },
];

const classLabel = (c) => `${c.modalidade}${c.turma ? " | " + c.turma : ""}`;

const getWeekday = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
};

const classesForDate = (iso) => {
  const wd = getWeekday(iso);
  return CLASS_SCHEDULE
    .filter((c) => c.days.includes(wd))
    .sort((a, b) => a.time.localeCompare(b.time));
};

const shiftDate = (iso, delta) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const brl = (n) =>
  (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
};

const shiftMonth = (key, delta) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const fmtDate = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

// Aplica a máscara 000.000.000-00 enquanto o usuário digita
const formatCPF = (value) => {
  const digits = (value || "").replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
};

// Validação do dígito verificador do CPF (algoritmo oficial da Receita Federal)
const isValidCPF = (value) => {
  const cpf = (value || "").replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calcDigit = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calcDigit(9) === Number(cpf[9]) && calcDigit(10) === Number(cpf[10]);
};

/* ------------------------------------------------------------------ */
/* Storage — versão standalone (localStorage do navegador)             */
/* ------------------------------------------------------------------ */

async function loadKey(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
async function saveKey(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Erro ao salvar", key, e);
  }
}

/* ------------------------------------------------------------------ */
/* Pequenos componentes visuais                                        */
/* ------------------------------------------------------------------ */

function BeltStripe({ faixa, graus }) {
  const b = getBelt(faixa);
  return (
    <div className="flex flex-col w-3 rounded-sm overflow-hidden" style={{ background: b.base }}>
      {b.bar && <div className="w-full" style={{ height: 8, background: b.bar, border: `1px solid ${LINE}` }} />}
      <div className="flex-1" />
      <div className="w-full py-1 flex flex-col items-center gap-[3px]" style={{ background: "#161616" }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="w-2 h-[3px] rounded-sm"
            style={{ background: i < graus ? GOLD : "#3a3a3a" }}
          />
        ))}
      </div>
    </div>
  );
}

function BeltBadge({ faixa, graus, small }) {
  const b = getBelt(faixa);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"}`}
      style={{ background: b.base, color: b.text, border: `1px solid ${LINE}` }}
    >
      {b.bar && <span className="inline-block rounded-full shrink-0" style={{ width: 7, height: 7, background: b.bar, border: `1px solid ${LINE}` }} />}
      {b.label}
      {graus > 0 && <span style={{ opacity: 0.8 }}>· {graus}º grau</span>}
    </span>
  );
}

function StatusPill({ paid }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
      style={{
        background: paid ? "rgba(92,138,92,0.15)" : "rgba(181,67,46,0.15)",
        color: paid ? GREEN : RED,
        border: `1px solid ${paid ? GREEN : RED}`,
      }}
    >
      {paid ? <Check size={12} /> : <Clock size={12} />}
      {paid ? "Pago" : "Pendente"}
    </span>
  );
}

function AttendancePill({ present }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
      style={{
        background: present ? "rgba(92,138,92,0.15)" : "rgba(155,160,163,0.12)",
        color: present ? GREEN : MUTED,
        border: `1px solid ${present ? GREEN : LINE}`,
      }}
    >
      {present ? <Check size={12} /> : <X size={12} />}
      {present ? "Presente" : "Ausente"}
    </span>
  );
}

function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-xl ${className}`}
      style={{ background: PANEL, border: `1px solid ${LINE}` }}
    >
      {children}
    </div>
  );
}

function Button({ children, variant = "primary", className = "", ...props }) {
  const styles = {
    primary: { background: GOLD, color: "#1A1503", border: `1px solid ${GOLD}` },
    ghost: { background: "transparent", color: TEXT, border: `1px solid ${LINE}` },
    danger: { background: "transparent", color: RED, border: `1px solid ${RED}` },
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-80 active:opacity-60 disabled:opacity-40 ${className}`}
      style={styles[variant]}
      {...props}
    >
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span style={{ color: MUTED }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle = {
  background: PANEL_2,
  border: `1px solid ${LINE}`,
  color: TEXT,
};
const inputClass = "rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 w-full";

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto"
        style={{ background: PANEL, border: `1px solid ${LINE}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 sticky top-0" style={{ background: PANEL, borderBottom: `1px solid ${LINE}` }}>
          <h3 className="font-bold text-base tracking-wide" style={{ color: TEXT }}>{title}</h3>
          <button onClick={onClose} style={{ color: MUTED }} className="hover:opacity-70">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Formulário de Aluno                                                 */
/* ------------------------------------------------------------------ */

function StudentForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(
    initial
      ? { categoria: "adulto", ...initial }
      : {
          nome: "",
          telefone: "",
          cpf: "",
          dataNascimento: "",
          categoria: "adulto",
          faixa: "branca",
          graus: 0,
          mensalidade: 150,
          dataMatricula: todayISO(),
          ativo: true,
        }
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const selectedBelt = getBelt(form.faixa);
  const maxGraus = selectedBelt.maxGraus ?? 4;
  const idade = calcAge(form.dataNascimento);
  const abaixoDaIdade = idade !== null && idade < selectedBelt.idadeMinima;
  const cpfOk = !form.cpf || isValidCPF(form.cpf);

  const setFaixa = (faixaId) => {
    const b = getBelt(faixaId);
    setForm((f) => ({
      ...f,
      faixa: faixaId,
      categoria: BELT_CATEGORY_OF[faixaId] || f.categoria,
      graus: Math.min(f.graus, b.maxGraus ?? 4),
    }));
  };

  return (
    <Modal title={initial ? "Editar aluno" : "Novo aluno"} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Field label="Nome completo">
          <input className={inputClass} style={inputStyle} value={form.nome}
            onChange={(e) => set("nome", e.target.value)} placeholder="Ex: João Silva" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Telefone / WhatsApp">
            <input className={inputClass} style={inputStyle} value={form.telefone}
              onChange={(e) => set("telefone", e.target.value)} placeholder="(11) 99999-9999" />
          </Field>
          <Field label="Data de nascimento">
            <input type="date" className={inputClass} style={inputStyle}
              value={form.dataNascimento || ""} onChange={(e) => set("dataNascimento", e.target.value)} />
          </Field>
        </div>
        <Field label="CPF">
          <input
            className={inputClass}
            style={{ ...inputStyle, ...(form.cpf && !cpfOk ? { borderColor: RED } : {}) }}
            value={form.cpf || ""}
            inputMode="numeric"
            maxLength={14}
            onChange={(e) => set("cpf", formatCPF(e.target.value))}
            placeholder="000.000.000-00"
          />
          {form.cpf && !cpfOk && (
            <span className="text-xs flex items-center gap-1" style={{ color: RED }}>
              <AlertCircle size={12} /> CPF inválido
            </span>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Faixa">
            <select className={inputClass} style={inputStyle} value={form.faixa}
              onChange={(e) => setFaixa(e.target.value)}>
              {CATEGORIA_ORDER.map((cat) => (
                <optgroup key={cat} label={CATEGORIA_LABELS[cat]}>
                  {BELT_TIERS[cat].map((b) => (
                    <option key={b.id} value={b.id}>{b.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label={`Graus (0-${maxGraus})`}>
            <input type="number" min={0} max={maxGraus} disabled={maxGraus === 0}
              className={inputClass} style={inputStyle}
              value={form.graus} onChange={(e) => set("graus", Math.max(0, Math.min(maxGraus, Number(e.target.value))))} />
          </Field>
        </div>
        <div className="text-xs -mt-2 flex items-center gap-1.5" style={{ color: abaixoDaIdade ? RED : MUTED }}>
          {abaixoDaIdade && <AlertCircle size={13} />}
          {abaixoDaIdade
            ? `Atenção: idade mínima IBJJF para ${selectedBelt.label} é ${selectedBelt.idadeMinima} anos (aluno tem ${idade}).`
            : `Idade mínima IBJJF para esta faixa: ${selectedBelt.idadeMinima} anos.`}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mensalidade (R$)">
            <input type="number" min={0} step="0.01" className={inputClass} style={inputStyle}
              value={form.mensalidade} onChange={(e) => set("mensalidade", Number(e.target.value))} />
          </Field>
          <Field label="Data de matrícula">
            <input type="date" className={inputClass} style={inputStyle}
              value={form.dataMatricula} onChange={(e) => set("dataMatricula", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm" style={{ color: TEXT }}>
          <input type="checkbox" checked={form.ativo} onChange={(e) => set("ativo", e.target.checked)} />
          Aluno ativo
        </label>
        <div className="flex gap-2 pt-2">
          <Button className="flex-1" disabled={!form.nome.trim() || !cpfOk} onClick={() => onSave(form)}>
            <Check size={16} /> Salvar
          </Button>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Formulário de Cobrança extra                                        */
/* ------------------------------------------------------------------ */

function ChargeForm({ students, initial, onSave, onClose }) {
  const [form, setForm] = useState(
    initial || {
      studentId: students[0]?.id || "",
      tipo: "Graduação",
      descricao: "",
      valor: "",
      data: todayISO(),
      pago: false,
    }
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal title={initial ? "Editar cobrança" : "Nova cobrança"} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Field label="Aluno">
          <select className={inputClass} style={inputStyle} value={form.studentId}
            onChange={(e) => set("studentId", e.target.value)}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.nome}</option>
            ))}
          </select>
        </Field>
        <Field label="Tipo de cobrança">
          <select className={inputClass} style={inputStyle} value={form.tipo}
            onChange={(e) => set("tipo", e.target.value)}>
            {CHARGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Descrição (opcional)">
          <input className={inputClass} style={inputStyle} value={form.descricao}
            onChange={(e) => set("descricao", e.target.value)} placeholder="Ex: Kimono infantil A2, tam. M..." />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor (R$)">
            <input type="number" min={0} step="0.01" className={inputClass} style={inputStyle}
              value={form.valor} onChange={(e) => set("valor", e.target.value)} />
          </Field>
          <Field label="Data">
            <input type="date" className={inputClass} style={inputStyle}
              value={form.data} onChange={(e) => set("data", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm" style={{ color: TEXT }}>
          <input type="checkbox" checked={form.pago} onChange={(e) => set("pago", e.target.checked)} />
          Já foi pago
        </label>
        <div className="flex gap-2 pt-2">
          <Button className="flex-1" disabled={!form.studentId}
            onClick={() => onSave({ ...form, valor: Number(form.valor) || 0 })}>
            <Check size={16} /> Salvar
          </Button>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                            */
/* ------------------------------------------------------------------ */

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${accent}22`, color: accent }}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider" style={{ color: MUTED }}>{label}</div>
        <div className="text-lg font-bold truncate" style={{ color: TEXT }}>{value}</div>
      </div>
    </Card>
  );
}

function Dashboard({ students, payments, charges, curMonthKey }) {
  const active = students.filter((s) => s.ativo);

  const monthPayments = payments.filter((p) => p.mes === curMonthKey);
  const paidThisMonth = monthPayments.filter((p) => p.pago);
  const revenueMonthlies = paidThisMonth.reduce((sum, p) => sum + p.valor, 0);

  const pendingMonthlyCount = active.filter((s) => {
    const rec = payments.find((p) => p.studentId === s.id && p.mes === curMonthKey);
    return !rec || !rec.pago;
  }).length;

  const chargesPaidThisMonth = charges.filter((c) => c.pago && c.data?.slice(0, 7) === curMonthKey);
  const revenueCharges = chargesPaidThisMonth.reduce((sum, c) => sum + c.valor, 0);
  const pendingCharges = charges.filter((c) => !c.pago);
  const pendingChargesValue = pendingCharges.reduce((sum, c) => sum + c.valor, 0);

  const recent = [...charges]
    .sort((a, b) => (b.data || "").localeCompare(a.data || ""))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Users} label="Alunos ativos" value={active.length} accent={GOLD} />
        <StatCard icon={DollarSign} label={`Receita · ${monthLabel(curMonthKey)}`}
          value={brl(revenueMonthlies + revenueCharges)} accent={GREEN} />
        <StatCard icon={Clock} label="Mensalidades pendentes" value={pendingMonthlyCount} accent={RED} />
        <StatCard icon={ShoppingBag} label="Cobranças pendentes" value={`${pendingCharges.length} · ${brl(pendingChargesValue)}`} accent={RED} />
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-bold mb-3 tracking-wide" style={{ color: MUTED }}>ÚLTIMAS COBRANÇAS</h3>
        {recent.length === 0 ? (
          <p className="text-sm" style={{ color: MUTED }}>Nenhuma cobrança registrada ainda.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {recent.map((c) => {
              const s = students.find((st) => st.id === c.studentId);
              return (
                <div key={c.id} className="flex items-center justify-between text-sm py-1.5" style={{ borderBottom: `1px solid ${LINE}` }}>
                  <div className="min-w-0">
                    <div style={{ color: TEXT }} className="truncate font-medium">{c.tipo} — {s?.nome || "Aluno removido"}</div>
                    <div style={{ color: MUTED }} className="text-xs">{fmtDate(c.data)}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span style={{ color: TEXT }} className="font-mono text-xs">{brl(c.valor)}</span>
                    <StatusPill paid={c.pago} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aba Alunos                                                          */
/* ------------------------------------------------------------------ */

function StudentsTab({ students, setStudents, payments, attendance, curMonthKey }) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const filtered = students.filter((s) =>
    s.nome.toLowerCase().includes(query.toLowerCase())
  );

  const handleSave = (data) => {
    if (editing) {
      setStudents((prev) => prev.map((s) => (s.id === editing.id ? { ...s, ...data } : s)));
    } else {
      setStudents((prev) => [...prev, { ...data, id: uid() }]);
    }
    setShowForm(false);
    setEditing(null);
  };

  const handleDelete = (id) => {
    if (confirm("Remover este aluno? Isso não apaga o histórico de pagamentos já lançados.")) {
      setStudents((prev) => prev.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: MUTED }} />
          <input
            className={inputClass}
            style={{ ...inputStyle, paddingLeft: "2.2rem" }}
            placeholder="Buscar aluno..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true); }}>
          <UserPlus size={16} /> Novo
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <p style={{ color: MUTED }}>Nenhum aluno encontrado.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((s) => {
            const rec = payments.find((p) => p.studentId === s.id && p.mes === curMonthKey);
            const paid = rec?.pago;
            const presencasMes = attendance.filter(
              (a) => a.date.slice(0, 7) === curMonthKey && a.studentIds.includes(s.id)
            ).length;
            return (
              <Card key={s.id} className="flex overflow-hidden">
                <BeltStripe faixa={s.faixa} graus={s.graus} />
                <div className="flex-1 p-3 flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold truncate" style={{ color: TEXT }}>{s.nome}</span>
                      {!s.ativo && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: LINE, color: MUTED }}>INATIVO</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <BeltBadge faixa={s.faixa} graus={s.graus} small />
                      <span className="text-xs" style={{ color: MUTED }}>{s.telefone || "sem telefone"}</span>
                    </div>
                    <div className="text-[11px] mt-1 flex items-center gap-1" style={{ color: MUTED }}>
                      <ClipboardCheck size={11} /> {presencasMes} presença(s) em {monthLabel(curMonthKey)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="font-mono text-sm" style={{ color: TEXT }}>{brl(s.mensalidade)}</div>
                      <StatusPill paid={!!paid} />
                    </div>
                    <button onClick={() => { setEditing(s); setShowForm(true); }} style={{ color: MUTED }} className="hover:opacity-70 p-1">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => handleDelete(s.id)} style={{ color: RED }} className="hover:opacity-70 p-1">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {showForm && (
        <StudentForm
          initial={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aba Mensalidades                                                     */
/* ------------------------------------------------------------------ */

function PaymentsTab({ students, payments, setPayments, curMonthKey, setCurMonthKey }) {
  const active = students.filter((s) => s.ativo);

  const togglePaid = (student) => {
    setPayments((prev) => {
      const idx = prev.findIndex((p) => p.studentId === student.id && p.mes === curMonthKey);
      if (idx === -1) {
        return [
          ...prev,
          {
            id: uid(),
            studentId: student.id,
            mes: curMonthKey,
            valor: student.mensalidade,
            pago: true,
            dataPagamento: todayISO(),
          },
        ];
      }
      const next = [...prev];
      const rec = next[idx];
      next[idx] = { ...rec, pago: !rec.pago, dataPagamento: !rec.pago ? todayISO() : rec.dataPagamento };
      return next;
    });
  };

  const totalPaid = active.reduce((sum, s) => {
    const rec = payments.find((p) => p.studentId === s.id && p.mes === curMonthKey);
    return sum + (rec?.pago ? rec.valor : 0);
  }, 0);
  const totalExpected = active.reduce((sum, s) => sum + s.mensalidade, 0);

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-3 flex items-center justify-between">
        <button onClick={() => setCurMonthKey(shiftMonth(curMonthKey, -1))} style={{ color: TEXT }} className="p-1 hover:opacity-70">
          <ChevronLeft size={20} />
        </button>
        <span className="font-bold tracking-wide" style={{ color: TEXT }}>{monthLabel(curMonthKey)}</span>
        <button onClick={() => setCurMonthKey(shiftMonth(curMonthKey, 1))} style={{ color: TEXT }} className="p-1 hover:opacity-70">
          <ChevronRight size={20} />
        </button>
      </Card>

      <Card className="p-3 flex items-center justify-between text-sm">
        <span style={{ color: MUTED }}>Recebido no mês</span>
        <span className="font-mono font-bold" style={{ color: GREEN }}>{brl(totalPaid)} <span style={{ color: MUTED, fontWeight: 400 }}>/ {brl(totalExpected)}</span></span>
      </Card>

      {active.length === 0 ? (
        <Card className="p-8 text-center"><p style={{ color: MUTED }}>Cadastre alunos ativos para lançar mensalidades.</p></Card>
      ) : (
        <div className="flex flex-col gap-2">
          {active.map((s) => {
            const rec = payments.find((p) => p.studentId === s.id && p.mes === curMonthKey);
            const paid = !!rec?.pago;
            return (
              <Card key={s.id} className="flex overflow-hidden">
                <BeltStripe faixa={s.faixa} graus={s.graus} />
                <div className="flex-1 p-3 flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="font-semibold truncate" style={{ color: TEXT }}>{s.nome}</div>
                    <div className="text-xs font-mono" style={{ color: MUTED }}>
                      {brl(s.mensalidade)}{paid && rec?.dataPagamento ? ` · pago em ${fmtDate(rec.dataPagamento)}` : ""}
                    </div>
                  </div>
                  <button onClick={() => togglePaid(s)} className="shrink-0">
                    <StatusPill paid={paid} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aba Cobranças extras                                                 */
/* ------------------------------------------------------------------ */

function ChargesTab({ students, charges, setCharges }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("todas");

  const handleSave = (data) => {
    if (editing) {
      setCharges((prev) => prev.map((c) => (c.id === editing.id ? { ...c, ...data } : c)));
    } else {
      setCharges((prev) => [{ ...data, id: uid() }, ...prev]);
    }
    setShowForm(false);
    setEditing(null);
  };

  const handleDelete = (id) => {
    if (confirm("Remover esta cobrança?")) {
      setCharges((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const togglePaid = (c) => {
    setCharges((prev) => prev.map((x) => (x.id === c.id ? { ...x, pago: !x.pago } : x)));
  };

  const list = charges
    .filter((c) => (filter === "todas" ? true : filter === "pagas" ? c.pago : !c.pago))
    .sort((a, b) => (b.data || "").localeCompare(a.data || ""));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <div className="flex-1 flex gap-1 p-1 rounded-lg" style={{ background: PANEL_2, border: `1px solid ${LINE}` }}>
          {[["todas", "Todas"], ["pendentes", "Pendentes"], ["pagas", "Pagas"]].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className="flex-1 text-xs font-semibold py-1.5 rounded-md transition-colors"
              style={{
                background: filter === k ? GOLD : "transparent",
                color: filter === k ? "#1A1503" : MUTED,
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true); }} disabled={students.length === 0}>
          <Plus size={16} /> Nova
        </Button>
      </div>

      {students.length === 0 && (
        <Card className="p-4 flex items-center gap-2 text-sm" style={{ color: MUTED }}>
          <AlertCircle size={16} /> Cadastre um aluno antes de lançar cobranças.
        </Card>
      )}

      {list.length === 0 ? (
        <Card className="p-8 text-center"><p style={{ color: MUTED }}>Nenhuma cobrança nesta categoria.</p></Card>
      ) : (
        <div className="flex flex-col gap-2">
          {list.map((c) => {
            const s = students.find((st) => st.id === c.studentId);
            return (
              <Card key={c.id} className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded" style={{ background: `${GOLD}22`, color: GOLD }}>
                      {c.tipo}
                    </span>
                    <span className="font-semibold truncate" style={{ color: TEXT }}>{s?.nome || "Aluno removido"}</span>
                  </div>
                  {c.descricao && <div className="text-xs mt-0.5 truncate" style={{ color: MUTED }}>{c.descricao}</div>}
                  <div className="text-xs mt-0.5" style={{ color: MUTED }}>{fmtDate(c.data)}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm" style={{ color: TEXT }}>{brl(c.valor)}</span>
                  <button onClick={() => togglePaid(c)}><StatusPill paid={c.pago} /></button>
                  <button onClick={() => { setEditing(c); setShowForm(true); }} style={{ color: MUTED }} className="hover:opacity-70 p-1">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(c.id)} style={{ color: RED }} className="hover:opacity-70 p-1">
                    <Trash2 size={14} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {showForm && (
        <ChargeForm
          students={students}
          initial={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aba Presença                                                         */
/* ------------------------------------------------------------------ */

function AttendanceTab({ students, attendance, setAttendance }) {
  const [date, setDate] = useState(todayISO());
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [query, setQuery] = useState("");

  const active = useMemo(
    () => [...students].filter((s) => s.ativo).sort((a, b) => a.nome.localeCompare(b.nome)),
    [students]
  );

  const dayClasses = useMemo(() => classesForDate(date), [date]);
  const weekdayLabel = WEEKDAY_NAMES[getWeekday(date)];

  const recordFor = useCallback(
    (classId, d = date) => attendance.find((a) => a.date === d && a.classId === classId),
    [attendance, date]
  );

  const selectedClass = dayClasses.find((c) => c.id === selectedClassId) || null;
  const selectedRecord = selectedClass ? recordFor(selectedClass.id) : null;
  const presentIds = selectedRecord?.studentIds || [];

  const toggleStudent = (studentId) => {
    setAttendance((prev) => {
      const idx = prev.findIndex((a) => a.date === date && a.classId === selectedClassId);
      if (idx === -1) {
        return [...prev, { id: uid(), date, classId: selectedClassId, studentIds: [studentId] }];
      }
      const rec = prev[idx];
      const already = rec.studentIds.includes(studentId);
      const next = [...prev];
      next[idx] = {
        ...rec,
        studentIds: already
          ? rec.studentIds.filter((id) => id !== studentId)
          : [...rec.studentIds, studentId],
      };
      return next;
    });
  };

  const setAll = (studentIds) => {
    setAttendance((prev) => {
      const idx = prev.findIndex((a) => a.date === date && a.classId === selectedClassId);
      if (idx === -1) {
        return [...prev, { id: uid(), date, classId: selectedClassId, studentIds }];
      }
      const next = [...prev];
      next[idx] = { ...next[idx], studentIds };
      return next;
    });
  };

  const filteredRoster = active.filter((s) => s.nome.toLowerCase().includes(query.toLowerCase()));

  /* ---------- Tela de chamada de uma turma específica ---------- */
  if (selectedClass) {
    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={() => { setSelectedClassId(null); setQuery(""); }}
          className="flex items-center gap-1.5 text-sm font-semibold self-start"
          style={{ color: GOLD }}
        >
          <ChevronLeft size={16} /> Voltar para as turmas do dia
        </button>

        <Card className="p-4">
          <div className="text-[11px] uppercase tracking-wider font-bold" style={{ color: GOLD }}>
            {fmtDate(date)} · {weekdayLabel}
          </div>
          <div className="font-bold text-lg mt-0.5" style={{ color: TEXT, fontFamily: "'Oswald', sans-serif" }}>
            {selectedClass.time} — {classLabel(selectedClass)}
          </div>
          <div className="text-sm mt-1" style={{ color: MUTED }}>
            {presentIds.length} de {active.length} aluno(s) presente(s)
          </div>
        </Card>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: MUTED }} />
            <input
              className={inputClass}
              style={{ ...inputStyle, paddingLeft: "2.2rem" }}
              placeholder="Buscar aluno..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setAll(active.map((s) => s.id))}>
            <Check size={14} /> Marcar todos
          </Button>
          <Button variant="ghost" className="flex-1" onClick={() => setAll([])}>
            <X size={14} /> Limpar
          </Button>
        </div>

        {active.length === 0 ? (
          <Card className="p-8 text-center"><p style={{ color: MUTED }}>Nenhum aluno ativo cadastrado.</p></Card>
        ) : filteredRoster.length === 0 ? (
          <Card className="p-8 text-center"><p style={{ color: MUTED }}>Nenhum aluno encontrado.</p></Card>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredRoster.map((s) => {
              const present = presentIds.includes(s.id);
              return (
                <Card key={s.id} className="flex overflow-hidden">
                  <BeltStripe faixa={s.faixa} graus={s.graus} />
                  <button
                    onClick={() => toggleStudent(s.id)}
                    className="flex-1 p-3 flex items-center justify-between gap-2 min-w-0 text-left"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate" style={{ color: TEXT }}>{s.nome}</div>
                      <div className="mt-1"><BeltBadge faixa={s.faixa} graus={s.graus} small /></div>
                    </div>
                    <div className="shrink-0"><AttendancePill present={present} /></div>
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ---------- Tela de grade do dia (lista de turmas) ---------- */
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-3 flex items-center justify-between">
        <button onClick={() => setDate((d) => shiftDate(d, -1))} style={{ color: TEXT }} className="p-1 hover:opacity-70">
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <div className="font-bold tracking-wide" style={{ color: TEXT }}>{fmtDate(date)}</div>
          <div className="text-xs" style={{ color: MUTED }}>{weekdayLabel}</div>
        </div>
        <button onClick={() => setDate((d) => shiftDate(d, 1))} style={{ color: TEXT }} className="p-1 hover:opacity-70">
          <ChevronRight size={20} />
        </button>
      </Card>

      {date !== todayISO() && (
        <button
          onClick={() => setDate(todayISO())}
          className="text-xs font-semibold self-center"
          style={{ color: GOLD }}
        >
          Voltar para hoje
        </button>
      )}

      {dayClasses.length === 0 ? (
        <Card className="p-8 text-center flex flex-col items-center gap-2">
          <CalendarDays size={24} style={{ color: MUTED }} />
          <p style={{ color: MUTED }}>Não há aulas de Jiu-Jitsu programadas neste dia.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {dayClasses.map((c) => {
            const rec = recordFor(c.id);
            const count = rec?.studentIds?.length || 0;
            return (
              <Card key={c.id} className="p-0 overflow-hidden">
                <button
                  onClick={() => { setSelectedClassId(c.id); setQuery(""); }}
                  className="w-full p-3 flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-lg flex flex-col items-center justify-center shrink-0 font-mono text-xs font-bold"
                      style={{ background: `${GOLD}18`, color: GOLD, border: `1px solid ${LINE}` }}
                    >
                      {c.time}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold truncate" style={{ color: TEXT }}>{classLabel(c)}</div>
                      <div className="text-xs mt-0.5" style={{ color: MUTED }}>
                        {rec ? `${count} presente(s) registrado(s)` : "Chamada ainda não feita"}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {rec ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
                        style={{ background: "rgba(92,138,92,0.15)", color: GREEN, border: `1px solid ${GREEN}` }}>
                        <ListChecks size={12} /> Feita
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
                        style={{ background: "transparent", color: MUTED, border: `1px solid ${LINE}` }}>
                        Fazer chamada
                      </span>
                    )}
                  </div>
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                  */
/* ------------------------------------------------------------------ */

export default function App() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("dashboard");
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [charges, setCharges] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [curMonthKey, setCurMonthKey] = useState(monthKey(new Date()));

  useEffect(() => {
    (async () => {
      const [st, pay, ch, att] = await Promise.all([
        loadKey("jj_students", []),
        loadKey("jj_payments", []),
        loadKey("jj_charges", []),
        loadKey("jj_attendance", []),
      ]);
      setStudents(st);
      setPayments(pay);
      setCharges(ch);
      setAttendance(att);
      setLoading(false);
    })();
  }, []);

  useEffect(() => { if (!loading) saveKey("jj_students", students); }, [students, loading]);
  useEffect(() => { if (!loading) saveKey("jj_payments", payments); }, [payments, loading]);
  useEffect(() => { if (!loading) saveKey("jj_charges", charges); }, [charges, loading]);
  useEffect(() => { if (!loading) saveKey("jj_attendance", attendance); }, [attendance, loading]);

  const TABS = [
    { id: "dashboard", label: "Painel", icon: LayoutGrid },
    { id: "alunos", label: "Alunos", icon: Users },
    { id: "presenca", label: "Presença", icon: ClipboardCheck },
    { id: "mensalidades", label: "Mensalidades", icon: DollarSign },
    { id: "cobrancas", label: "Cobranças", icon: Receipt },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: INK, color: MUTED }}>
        Carregando...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: INK, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        ::selection { background: ${GOLD}55; }
        input:focus, select:focus { border-color: ${GOLD} !important; }
      `}</style>

      <header className="sticky top-0 z-20 px-4 pt-5 pb-3" style={{ background: INK, borderBottom: `1px solid ${LINE}` }}>
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-8 rounded-sm" style={{ background: `linear-gradient(180deg, ${GOLD}, ${GOLD_DIM})` }} />
          <div>
            <h1 className="text-lg font-bold tracking-tight leading-none" style={{ fontFamily: "'Oswald', sans-serif", color: TEXT, letterSpacing: "0.02em" }}>
              CONTROLE DA ACADEMIA
            </h1>
            <p className="text-xs mt-0.5" style={{ color: MUTED }}>Alunos · Mensalidades · Loja</p>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-4 max-w-lg w-full mx-auto pb-24">
        {tab === "dashboard" && <Dashboard students={students} payments={payments} charges={charges} curMonthKey={curMonthKey} />}
        {tab === "alunos" && <StudentsTab students={students} setStudents={setStudents} payments={payments} attendance={attendance} curMonthKey={curMonthKey} />}
        {tab === "presenca" && <AttendanceTab students={students} attendance={attendance} setAttendance={setAttendance} />}
        {tab === "mensalidades" && (
          <PaymentsTab students={students} payments={payments} setPayments={setPayments} curMonthKey={curMonthKey} setCurMonthKey={setCurMonthKey} />
        )}
        {tab === "cobrancas" && <ChargesTab students={students} charges={charges} setCharges={setCharges} />}
      </main>

      <nav
        className="fixed bottom-0 left-0 right-0 flex justify-center z-20"
        style={{ background: PANEL, borderTop: `1px solid ${LINE}` }}
      >
        <div className="flex w-full max-w-lg">
          {TABS.map((t) => {
            const Icon = t.icon;
            const activeTab = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 relative"
                style={{ color: activeTab ? GOLD : MUTED }}
              >
                {activeTab && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full" style={{ background: GOLD }} />}
                <Icon size={19} />
                <span className="text-[9.5px] font-semibold leading-tight text-center px-0.5">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
