# "Send a correction"

Every profile, and the tree view, has a "Send Steven a correction" button. It
opens a short form (a note and the sender's name, nothing else) and emails the
note to Steven through [Web3Forms](https://web3forms.com) (free up to 250 a
month).
Nothing on the tree changes by itself: Steven updates `src/data/people.json`
and `unions.json` from the notes he gets.

## Turning it on

1. Create a free access key at web3forms.com with the email address the notes
   should go to (the key arrives by email).
2. In GitHub > Settings > Secrets and variables > Actions > Variables, add
   `WEB3FORMS_KEY` with that key. It's safe to be public.
3. Merge to `main`. Until the variable is set the buttons stay hidden.

## Trying it without a key

    npm run build:preview
    npx vite preview --outDir dist-preview

The preview shows the buttons but sends nothing.
