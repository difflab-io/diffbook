import { atom } from 'nanostores';

/** Slug of the heading currently in view -- written by TableOfContent's scroll-spy. */
export const activeHeading = atom<string>('');

/** Whether the mobile sidebar sheet is open -- toggled by Navbar. */
export const mobileMenuOpen = atom<boolean>(false);

/** Whether the Search dialog is open -- toggled by Search / Cmd+K. */
export const searchOpen = atom<boolean>(false);
