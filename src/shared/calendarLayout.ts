/**
 * Các thuật toán bố cục thuần dùng chung cho cả hai phiên bản giao diện.
 * Không phụ thuộc React hoặc kiểu dữ liệu riêng của từng version.
 */
export type TimeInterval = {
  id: string;
  start: number;
  end: number;
};

export type IntervalPlacement = {
  lane: number;
  laneCount: number;
};

/**
 * Phân các khoảng thời gian giao nhau vào những làn riêng.
 * - Hai khoảng chỉ chạm nhau ở điểm kết thúc không được xem là giao nhau.
 * - Làn được tái sử dụng ngay khi sự kiện trước kết thúc.
 * - Mỗi nhóm giao nhau liên thông có số làn riêng, tránh thu hẹp các nhóm
 *   sự kiện không liên quan chỉ vì một thời điểm khác trong ngày quá đông.
 */
export function layoutOverlappingIntervals<T extends TimeInterval>(
  intervals: readonly T[],
): Map<string, IntervalPlacement> {
  const sorted = intervals
    .map((item, order) => ({
      item,
      order,
      start: Number.isFinite(item.start) ? item.start : 0,
      end: Math.max(
        Number.isFinite(item.start) ? item.start + 1 : 1,
        Number.isFinite(item.end) ? item.end : 0,
      ),
    }))
    .sort(
      (a, b) =>
        a.start - b.start || a.end - b.end || a.order - b.order,
    );

  const result = new Map<string, IntervalPlacement>();
  let component: typeof sorted = [];
  let componentEnd = Number.NEGATIVE_INFINITY;

  const placeComponent = () => {
    if (component.length === 0) return;

    const laneEnds: number[] = [];
    const componentPlacements: Array<{ id: string; lane: number }> = [];

    for (const entry of component) {
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= entry.start);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(entry.end);
      } else {
        laneEnds[lane] = entry.end;
      }
      componentPlacements.push({ id: entry.item.id, lane });
    }

    const laneCount = Math.max(1, laneEnds.length);
    for (const placement of componentPlacements) {
      result.set(placement.id, { lane: placement.lane, laneCount });
    }

    component = [];
    componentEnd = Number.NEGATIVE_INFINITY;
  };

  for (const entry of sorted) {
    if (component.length > 0 && entry.start >= componentEnd) {
      placeComponent();
    }

    component.push(entry);
    componentEnd = Math.max(componentEnd, entry.end);
  }

  placeComponent();
  return result;
}

function estimateTextWidth(text: string): number {
  let width = 0;
  for (const character of text) {
    if (/\s/u.test(character)) width += 3.5;
    else if (/[ilI1.,:;!'|]/u.test(character)) width += 3.2;
    else if (/[MW@#%&]/u.test(character)) width += 8;
    else width += 6.1;
  }
  return width;
}

/**
 * Ước lượng chiều rộng một cột Week từ nội dung thực tế của ngày đó.
 * Chiều rộng chỉ ảnh hưởng bố cục ngang; không tác động đến trục thời gian.
 */
export function getAdaptiveColumnWidth(input: {
  titles: readonly string[];
  itemCount: number;
  concurrentLaneCount?: number;
}): number {
  const baseWidth = 160;
  const longestText = input.titles.reduce(
    (maximum, title) => Math.max(maximum, estimateTextWidth(title)),
    0,
  );
  const textWidth = Math.min(360, Math.ceil(longestText + 44));
  const densityWidth =
    baseWidth + Math.min(64, Math.max(0, input.itemCount - 1) * 5);
  const laneWidth = Math.max(1, input.concurrentLaneCount ?? 1) * 112;

  return Math.max(baseWidth, textWidth, densityWidth, laneWidth);
}
