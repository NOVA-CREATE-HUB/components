import { Worksheet, type Workbook } from "@nova-create-hub/components";

const budget: Workbook = {
  fileName: "Budget 2026.xlsx",
  sheets: [
    {
      name: "Budget",
      columns: [
        { key: "item", width: 260 },
        { key: "q1", width: 130, format: "accounting" },
        { key: "q2", width: 130, format: "accounting" },
      ],
      rows: [
        { id: "title", kind: "title", cells: { item: "Budget de fonctionnement 2026" } },
        { id: "head", kind: "head", cells: { item: "Poste", q1: "T1", q2: "T2" } },
        { id: "staff", kind: "section", cells: { item: "Personnel" } },
        { id: "salaries", kind: "line", group: "staff", indent: 1, cells: { item: "Salaires", q1: 1_250_000, q2: 1_262_500 } },
        { id: "training", kind: "line", group: "staff", indent: 1, cells: { item: "Formation", q1: 84_000, q2: 61_250 } },
        {
          id: "staff-total",
          kind: "subtotal",
          group: "staff",
          cells: { item: "Total personnel", q1: 1_334_000, q2: 1_323_750 },
          formulas: { q1: "=SUM(B4:B5)", q2: "=SUM(C4:C5)" },
        },
      ],
    },
  ],
};

export function WorksheetLabelsExample() {
  return (
    <Worksheet
      workbook={budget}
      locale="fr-FR"
      labels={{
        readOnly: "Lecture seule",
        ready: "Prêt",
        average: "Moyenne",
        count: "Nombre",
        sum: "Somme",
        showTotalsOnly: "Afficher les totaux",
        showEveryLine: "Afficher toutes les lignes",
        collapse: (section) => `Réduire ${section}`,
        expand: (section) => `Développer ${section}`,
        selectedCell: "Cellule active",
        cellContents: "Contenu de la cellule",
        sheets: "Feuilles",
        grid: (sheet) => `Feuille ${sheet}. Utilisez les flèches pour vous déplacer.`,
      }}
    />
  );
}
