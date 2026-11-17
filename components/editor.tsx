'use client'

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Box, IconButton, InputBase, Typography } from '@mui/material';
import {
  FormatBold,
  FormatClear,
  FormatItalic,
  FormatListBulleted,
  FormatListNumbered,
  FormatUnderlined,
  InsertLink,
} from '@mui/icons-material';
import { EditorProps } from '../types/types';

type ToggleCommand = 'bold' | 'italic' | 'underline' | 'insertOrderedList' | 'insertUnorderedList';

const TOGGLES: { command: ToggleCommand; label: string; icon: React.ReactNode }[] = [
  { command: 'bold', label: 'Bold', icon: <FormatBold fontSize='small' /> },
  { command: 'italic', label: 'Italic', icon: <FormatItalic fontSize='small' /> },
  { command: 'underline', label: 'Underline', icon: <FormatUnderlined fontSize='small' /> },
];

const LISTS: { command: ToggleCommand; label: string; icon: React.ReactNode }[] = [
  { command: 'insertOrderedList', label: 'Numbered list', icon: <FormatListNumbered fontSize='small' /> },
  { command: 'insertUnorderedList', label: 'Bulleted list', icon: <FormatListBulleted fontSize='small' /> },
];

const BLOCKS = [
  { value: 'p', label: 'Normal' },
  { value: 'h1', label: 'Heading 1' },
  { value: 'h2', label: 'Heading 2' },
  { value: 'h3', label: 'Heading 3' },
];

// contentEditable leaves '<br>' or empty blocks behind once cleared, so report text-less content as ''
const toValue = (el: HTMLElement) => (el.textContent?.trim() ? el.innerHTML : '');

// only allow web and mail links, so a pasted 'javascript:' URL can't become a link
const normalizeUrl = (raw: string) => {
  const url = raw.trim();
  if (!url) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  return /^(https?|mailto):/i.test(withScheme) ? withScheme : null;
};

export default function Editor({
  onChange,
  value,
  placeholder,
  setIsTextFieldFocused,
  autoFocus,
}: EditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  // the caret position, kept so commands from the block <select> or link input apply where the user was typing
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<Partial<Record<ToggleCommand, boolean>>>({});
  const [block, setBlock] = useState('p');
  const [linkDraft, setLinkDraft] = useState<string | null>(null);
  // formatting stays tucked away until asked for; Ctrl/Cmd+B/I/U still work while it's hidden
  const [showFormatting, setShowFormatting] = useState(false);
  const toolbarId = useId();

  // Only write the DOM when the value really differs (initial value, or cleared after submit).
  // Rewriting innerHTML on every keystroke would move the caret back to the start.
  useEffect(() => {
    const el = editorRef.current;
    if (el && value !== toValue(el)) el.innerHTML = value;
  }, [value]);

  useEffect(() => {
    // Enter makes <p> instead of <div>, and formatting uses <b>/<i> tags instead of inline styles
    document.execCommand('defaultParagraphSeparator', false, 'p');
    document.execCommand('styleWithCSS', false, 'false');
    if (autoFocus) editorRef.current?.focus();
  }, [autoFocus]);

  const refreshToolbar = useCallback(() => {
    const el = editorRef.current;
    const selection = document.getSelection();
    if (!el || !selection?.rangeCount || !el.contains(selection.anchorNode)) return;
    savedRange.current = selection.getRangeAt(0).cloneRange();
    setActive(Object.fromEntries(
      [...TOGGLES, ...LISTS].map(({ command }) => [command, document.queryCommandState(command)])
    ));
    const current = String(document.queryCommandValue('formatBlock')).toLowerCase();
    setBlock(BLOCKS.some(b => b.value === current) ? current : 'p');
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', refreshToolbar);
    return () => document.removeEventListener('selectionchange', refreshToolbar);
  }, [refreshToolbar]);

  const exec = (command: string, arg?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const selection = document.getSelection();
    if (savedRange.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
    document.execCommand(command, false, arg);
    onChange(toValue(el));
    refreshToolbar();
  };

  const applyLink = () => {
    const url = normalizeUrl(linkDraft ?? '');
    setLinkDraft(null);
    if (!url) {
      editorRef.current?.focus();
      return;
    }
    if (savedRange.current && !savedRange.current.collapsed) {
      exec('createLink', url);
    } else {
      // nothing selected: insert the URL itself as the link text
      const a = document.createElement('a');
      a.href = url;
      a.textContent = url;
      exec('insertHTML', a.outerHTML);
    }
  };

  // keep the editor's selection when a toolbar button is pressed
  const keepSelection = (e: React.MouseEvent) => e.preventDefault();

  const renderButton = ({ command, label, icon }: { command: ToggleCommand; label: string; icon: React.ReactNode }) => (
    <IconButton
      key={command}
      size='small'
      aria-label={label}
      title={label}
      aria-pressed={!!active[command]}
      onMouseDown={keepSelection}
      onClick={() => exec(command)}
      sx={{ borderRadius: 1, color: active[command] ? 'success.main' : 'text.primary' }}
    >
      {icon}
    </IconButton>
  );

  return (
    <Box
      // focus moving between the text area, block select and link input still counts as "in the editor"
      onFocus={() => setIsTextFieldFocused?.(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsTextFieldFocused?.(false);
      }}
      sx={{
        border: '1px solid #ccc',
        borderRadius: 3,
        bgcolor: '#fff',
        transition: 'border-color 150ms',
        '&:focus-within': { borderColor: '#666' },
      }}
    >
      <Box sx={{ position: 'relative' }}>
        {value === '' && (
          <Typography
            aria-hidden
            sx={{
              position: 'absolute',
              top: 12,
              left: 15,
              fontSize: { xs: 14, sm: 16 },
              fontStyle: 'italic',
              color: 'text.disabled',
              pointerEvents: 'none',
            }}
          >
            {placeholder ?? 'Body'}
          </Typography>
        )}
        <Box
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role='textbox'
          aria-multiline
          aria-label={placeholder ?? 'Body'}
          onInput={(e: React.FormEvent<HTMLDivElement>) => onChange(toValue(e.currentTarget))}
          // paste as plain text so outside HTML (styles, scripts, tracking markup) never lands in the post
          onPaste={(e: React.ClipboardEvent<HTMLDivElement>) => {
            e.preventDefault();
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          }}
          sx={{
            minHeight: 80,
            maxHeight: 400,
            overflowY: 'auto',
            paddingX: '15px',
            paddingY: '12px',
            fontSize: { xs: 14, sm: 16 },
            color: '#424242',
            outline: 'none',
            '& p, & h1, & h2, & h3': { margin: 0 },
            '& ol, & ul': { margin: 0, paddingLeft: 3 },
            '& a': { color: 'blue', textDecoration: 'underline' },
          }}
        />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5, paddingX: 1, paddingBottom: 0.5 }}>
        <IconButton
          size='small'
          aria-label={showFormatting ? 'Hide formatting' : 'Show formatting'}
          title={showFormatting ? 'Hide formatting' : 'Show formatting'}
          aria-expanded={showFormatting}
          aria-controls={toolbarId}
          onMouseDown={keepSelection}
          onClick={() => setShowFormatting(prev => !prev)}
          sx={{
            borderRadius: 1,
            fontSize: 15,
            fontWeight: 600,
            lineHeight: 1,
            minWidth: 32,
            color: showFormatting ? 'success.main' : 'text.secondary',
            bgcolor: showFormatting ? 'action.selected' : 'transparent',
          }}
        >
          Aa
        </IconButton>
        {showFormatting && (
        <Box
          id={toolbarId}
          role='toolbar'
          aria-label='Formatting'
          sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5, flex: 1 }}
        >
          <Box
            component='select'
            aria-label='Text style'
            value={block}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => exec('formatBlock', `<${e.target.value}>`)}
            sx={{ border: 'none', bgcolor: 'transparent', fontSize: 14, fontWeight: 500, marginRight: 1, cursor: 'pointer' }}
          >
            {BLOCKS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
          </Box>
          {TOGGLES.map(renderButton)}
          <IconButton
            size='small'
            aria-label='Link'
            title='Link'
            onMouseDown={keepSelection}
            onClick={() => setLinkDraft('')}
            sx={{ borderRadius: 1 }}
          >
            <InsertLink fontSize='small' />
          </IconButton>
          {LISTS.map(renderButton)}
          <IconButton
            size='small'
            aria-label='Clear formatting'
            title='Clear formatting'
            onMouseDown={keepSelection}
            onClick={() => {
              exec('removeFormat');
              exec('unlink');
              exec('formatBlock', '<p>');
            }}
            sx={{ borderRadius: 1 }}
          >
            <FormatClear fontSize='small' />
          </IconButton>
          {linkDraft !== null && (
            <InputBase
              autoFocus
              placeholder='Paste a link and press Enter'
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault(); // don't submit the surrounding form
                  applyLink();
                } else if (e.key === 'Escape') {
                  setLinkDraft(null);
                  editorRef.current?.focus();
                }
              }}
              onBlur={() => setLinkDraft(null)}
              inputProps={{ 'aria-label': 'Link URL' }}
              sx={{ flex: 1, minWidth: 180, fontSize: 14, paddingX: 1, border: '1px solid #ccc', borderRadius: 1 }}
            />
          )}
        </Box>
        )}
      </Box>
    </Box>
  );
}
