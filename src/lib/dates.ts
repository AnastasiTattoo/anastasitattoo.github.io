const DAY_MS = 24 * 60 * 60 * 1000;

const toDateString = (date: Date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-');

const parseDate = (dateString: string) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** Default expiry of a new gift card: the same day next year. */
export const oneYearFromToday = () => {
  const date = startOfToday();
  date.setFullYear(date.getFullYear() + 1);
  return toDateString(date);
};

/** Whole days from today until the date; 0 or less means it has expired. */
export const getDaysLeft = (dateString: string) => Math.round((parseDate(dateString).getTime() - startOfToday().getTime()) / DAY_MS);

/** E.g. `9 Dec 2027`. */
export const formatDate = (dateString: string) => parseDate(dateString)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const isExpired = (dateString?: string) => !!dateString && getDaysLeft(dateString) <= 0;
