import { ChevronLeft, ChevronRight } from "lucide-react";

const btn =
  "inline-flex items-center gap-1 rounded-lg border border-panel-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-panel-50 disabled:cursor-not-allowed disabled:opacity-50";

export default function Paginator(props: {
  page: number;
  totalPages: number;
  total: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}) {
  const { page, totalPages, total, disabled, onPageChange } = props;
  return (
    <div className="flex items-center justify-between px-1">
      <div className="text-xs text-gray-500">
        Página <span className="font-semibold text-gray-800">{page}</span> de{" "}
        <span className="font-semibold text-gray-800">{totalPages || 1}</span> ({total}{" "}
        resultados)
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || disabled}
          onClick={() => onPageChange(page - 1)}
          className={btn}
        >
          <ChevronLeft size={14} />
          Anterior
        </button>
        <button
          type="button"
          disabled={page >= totalPages || disabled}
          onClick={() => onPageChange(page + 1)}
          className={btn}
        >
          Siguiente
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
