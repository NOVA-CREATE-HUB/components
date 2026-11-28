import { useCallback, useState } from "react";
import type { TableDetailCellProps } from "../../types/table-detail-cell";
import { cn } from "../../utils/cn";
import "../record-cell/styles/record-cell.css";
import "./styles/table-detail-cell.css";

export function TableDetailCell({ title, icon, imageSrc, reference, meta, className, classNames }: TableDetailCellProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const failImage = useCallback(() => setFailedImage(imageSrc), [imageSrc]);
  const showImage = imageSrc && imageSrc !== failedImage;

  return (
    <span className={cn("nova-table-detail-cell", "nova-record-cell", classNames?.root, className)}>
      <span className={cn("nova-table-detail-cell__visual", "nova-record-cell__visual", classNames?.visual)} aria-hidden="true">
        {showImage ? <img src={imageSrc} alt="" onError={failImage} /> : icon}
      </span>
      <span className={cn("nova-table-detail-cell__content", "nova-record-cell__content", classNames?.content)}>
        <span className={cn("nova-table-detail-cell__title", "nova-record-cell__title", classNames?.title)}>{title}</span>
        {reference ? <span className={cn("nova-table-detail-cell__reference", "nova-record-cell__reference", classNames?.reference)}>{reference}</span> : null}
        {meta ? <span className={cn("nova-table-detail-cell__meta", "nova-record-cell__meta", classNames?.meta)}>{meta}</span> : null}
      </span>
    </span>
  );
}
