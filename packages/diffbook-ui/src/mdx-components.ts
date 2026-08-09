import { Bookmark } from './components/Bookmark.js';
import { Chart } from './components/Chart.js';
import { CodeBlockCopy } from './components/CodeBlockCopy.js';
import { LanguageTabsCodeBlock } from './components/LanguageTabsCodeBlock.js';
import { MultiFileCodeBlock } from './components/MultiFileCodeBlock.js';
import { Manim } from './components/Manim.js';
import { Figure } from './components/Figure.js';
import { Mermaid } from './components/Mermaid.js';
import { MultipleChoiceQuestion } from './components/MultipleChoiceQuestion.js';
import { Notice } from './components/Notice.js';
import { NumericQuestion } from './components/NumericQuestion.js';
import { QA } from './components/QA.js';
import { Quiz } from './components/Quiz.js';
import { SingleChoiceQuestion } from './components/SingleChoiceQuestion.js';
import { YoutubeVideo } from './components/YouTube.js';

export const mdxComponents = {
  Bookmark,
  Chart,
  CodeBlockCopy,
  Figure,
  LanguageTabsCodeBlock,
  Manim,
  Mermaid,
  MultiFileCodeBlock,
  MultipleChoiceQuestion,
  Notice,
  NumericQuestion,
  QA,
  Quiz,
  SingleChoiceQuestion,
  YoutubeVideo,
  YouTube: YoutubeVideo, // back-compat alias
} as const;

export type MdxComponents = typeof mdxComponents;
