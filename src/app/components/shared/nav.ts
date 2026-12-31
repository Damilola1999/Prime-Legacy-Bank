export interface NavLink {
  label: string;
  path: string;
  icon: string;
}

export const ICONS = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
  savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  kyc: 'M3 5h18v14H3zM7 10a2 2 0 1 0 0-4M14 9h4M14 13h4M6 16c.5-1.5 2-2 3-2s2.5.5 3 2',
  data: 'M5 12h3l2-6 4 12 2-6h3',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z',
  bank: 'M3 10l9-6 9 6M5 10v9M9 10v9M15 10v9M19 10v9M3 21h18',
  security: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  insights: 'M3 3v18h18M7 14l4-4 3 3 5-6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  plus: 'M12 5v14M5 12h14',
  close: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  down: 'M12 5v14M6 13l6 6 6-6',
  up: 'M12 19V5M6 11l6-6 6 6',
};

export const NAV_LINKS: NavLink[] = [
  { label: 'Dashboard', path: '/dashboard', icon: ICONS.dashboard },
  { label: 'Send money', path: '/transfer', icon: ICONS.send },
  { label: 'Withdraw', path: '/withdraw', icon: ICONS.bank },
  { label: 'Transactions', path: '/transactions', icon: ICONS.transactions },
  { label: 'Savings', path: '/savings', icon: ICONS.savings },
  { label: 'Loans', path: '/loans', icon: ICONS.loans },
  { label: 'Bills', path: '/bills', icon: ICONS.bills },
  { label: 'Data', path: '/data', icon: ICONS.data },
  { label: 'Insights', path: '/insights', icon: ICONS.insights },
  { label: 'KYC', path: '/kyc', icon: ICONS.kyc },
  { label: 'Security', path: '/security', icon: ICONS.security },
];

export const BOTTOM_LINKS: NavLink[] = [
  { label: 'Home', path: '/dashboard', icon: ICONS.dashboard },
  { label: 'Send', path: '/transfer', icon: ICONS.send },
  { label: 'Transactions', path: '/transactions', icon: ICONS.transactions },
  { label: 'Savings', path: '/savings', icon: ICONS.savings },
];
