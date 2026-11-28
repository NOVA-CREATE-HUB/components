import type { Icon } from "@phosphor-icons/react";
import { DownloadSimpleIcon, FileCodeIcon, FileXlsIcon, PrinterIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useMemo, useState } from "react";
import { Button } from "../button/Button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverPortal,
} from "../popover/Popover";
import type {
  ExportButtonProps,
  ExportFormat,
} from "../../types/export-button";
import {
  exportToCsv,
  exportToXlsx,
  exportToPdf,
  formatFilenameTimestamp,
} from "../../utils/export";
import { cn } from "../../utils/cn";

const FORMAT_CONFIG: Record<ExportFormat, { label: string; icon: Icon }> = {
  csv: { label: "Export as CSV", icon: FileCodeIcon },
  xlsx: { label: "Export as Excel", icon: FileXlsIcon },
  pdf: { label: "Export as PDF", icon: PrinterIcon },
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function ExportButton<T>({
  data,
  columns,
  title,
  filename,
  filtersDescription,
  formats = ["csv", "xlsx", "pdf"],
  label = "Export",
  align = "end",
  side = "bottom",
  sideOffset = 4,
  classNames,
  variant = "outline",
  size = "md",
  className,
  ...buttonProps
}: ExportButtonProps<T>) {
  const [open, setOpen] = useState(false);

  const baseFilename = useMemo(() => {
    const baseName = filename ?? slugify(title);
    const filtersSlug = filtersDescription ? slugify(filtersDescription) : null;

    return [baseName, filtersSlug, formatFilenameTimestamp(new Date())]
      .filter(Boolean)
      .join("-");
  }, [filename, title, filtersDescription]);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      setOpen(false);

      switch (format) {
        case "csv":
          exportToCsv(data, columns, `${baseFilename}.csv`);
          break;
        case "xlsx":
          await exportToXlsx(data, columns, `${baseFilename}.xlsx`);
          break;
        case "pdf":
          await exportToPdf(data, columns, `${baseFilename}.pdf`, {
            title,
            recordCount: data.length,
            filters: filtersDescription,
          });
          break;
      }
    },
    [data, columns, baseFilename, title, filtersDescription],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={cn(classNames?.trigger, className)}
          {...buttonProps}
        >
          <DownloadSimpleIcon size={16} aria-hidden />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          className={cn("nova-popover--menu", classNames?.menu)}
          side={side}
          align={align}
          sideOffset={sideOffset}
        >
          <ul className="nova-popover__menu">
            {formats.map((format) => {
              const { label: formatLabel, icon: Icon } = FORMAT_CONFIG[format];

              return (
                <li key={format}>
                  <button
                    type="button"
                    className={cn("nova-popover__menu-item", classNames?.menuItem)}
                    onClick={() => handleExport(format)}
                  >
                    <Icon size={14} aria-hidden />
                    {formatLabel}
                  </button>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  );
}
