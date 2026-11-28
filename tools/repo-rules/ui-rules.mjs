import listItemRules from "./rules/list-item-rules.mjs";
import noticeRules from "./rules/notice-placement.mjs";
import tabCountRules from "./rules/tab-count-rules.mjs";
import distributionRules from "./rules/distribution-rules.mjs";

export {
  noInformationalNotice,
  noNoticeInPopup,
  noticesAtPageTop,
  noticesOutsideSurfaces,
  oneNoticePerPage,
} from "./rules/notice-placement.mjs";

export { tabCountsUseBadge } from "./rules/tab-count-rules.mjs";

export { statusDistributionIsChart } from "./rules/distribution-rules.mjs";

export { groupedFormFields } from "./rules/form-card-rules.mjs";

export { listItemsHaveGap, dashboardListsScroll } from "./rules/list-item-rules.mjs";

export default [...listItemRules, ...noticeRules, ...tabCountRules, ...distributionRules];
