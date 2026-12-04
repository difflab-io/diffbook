import { Command } from 'commander';
import { version } from './version.js';
import {
  addBook,
  devBook,
  down,
  exportBook,
  initBook,
  listBooks,
  open,
  previewBook,
  status,
  up,
  withErrors,
} from './runtime.js';

export function createProgram(): Command {
  const program = new Command();
  program.name('diffbook').description('Registered documentation books').version(version).showHelpAfterError();
  program.action(() => program.outputHelp());
  program
    .command('init')
    .option('--title <title>', 'book title')
    .option('--yes', 'accept defaults')
    .action(withErrors(initBook));
  program.command('up').option('-p, --port <port>', 'port', '4322').action(withErrors(up));
  program.command('down').action(withErrors(down));
  program.command('status').action(withErrors(status));
  program.command('open').option('-p, --port <port>', 'port', '4321').action(withErrors(open));
  program.command('dev').option('-p, --port <port>', 'port', '3000').action(withErrors(devBook));
  program.command('preview').option('-p, --port <port>', 'port', '4321').action(withErrors(previewBook));
  program
    .command('export')
    .option('--project [dir]', 'project directory (default: cwd when flag is present)')
    .requiredOption('-o, --out <dir>', 'output directory')
    .requiredOption('-b, --base <path>', 'base path')
    .action(withErrors(exportBook));
  program.command('books').action(withErrors(listBooks));
  program
    .command('add <source>')
    .option('--git', 'register a Git descriptor')
    .option('--ref <ref>')
    .option('--subdirectory <path>')
    .action(withErrors(addBook));
  return program;
}
