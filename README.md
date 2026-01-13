# cbcontext (cbctx)

_Codebase context for LLMs_

pack codebase context into text for llms and apply their changes

# usage

1. make a [`.cbcontext`](#cbcontext-format) file, and put in your relevant files (the ones which the ai needs to see), and other project info:

```txt
@@src/**/*.ts        // file skeletons of every ts file
@src/auth/handler.ts // the whole ts file
@docs/usage.md       // specific md file

// your instruction/system prompt, project details, formatting and so on
This is a TypeScript CLI. Use comments sparingly. Do not use semicolons.
```

2. run `npx cbctx pack` and answer some questions
3. go into your favorite chat (chatgpt in the web, local ollama etc) and paste in the message
4. copy the response, run `npx cbctx apply`, paste it, confirm your changes

# docs

this cli has such core functionality:

- `npx cbctx pack` -- generates context based on your codebase, and **outputs a plaintext message, ready to send to any llm or chat of your choice**. the context/message includes:
  - your project file tree (with respect to .gitignore)
  - internal instruction for better responses and json formatting
  - file content of **`.cbcontext`** (more on that later)
  - common configs, such as `package.json`
- `npx cbctx apply` -- applies changes to your files, based on the response from the llm.
  - the llm will output raw json with the changes, and if you wish so, you can paste it here and it applies those changes (when you consent)
  - this allows for quicker file edits, instead of having to manually edit parts of the code

# `.cbcontext` format

this file is a regular plaintext file, kind of like `.cursorrules`, which cbcontext uses as a system instruction/project description.

although, it has special tags, which you can use to further improve it:

- `@` -- include a file in the context. resolves to the contents of the provided file, but with newlines stripped for less token usage. example: `@src/mod/file.js`. this also works with folders like in gitignore, so you can do `@docs/**/*.md`.
- `@@` -- include a file "skeleton" in the context. resolves to the function definitions, but without their implementation. this supports most languages, but it uses basic string operations instead of a true AST, so expect irregularities in other noncommon languages.
- `@@all` -- includes skeletons of all files. use carefully.
- `@all` -- includes ALL files. _use this carefully_, since it may skyrocket your token usage, and in **most** cases, cut off your message.
- `@nosystem` -- dont include the system prompt to output code changes as json. might be useful if you need just the file context.
- `@ignorefile` -- immediately stops reading the config. everything before this will be included, everything after not. useful for commenting out big parts of files, especially considering that we dont ahve `/* ... */` here.
- `//` -- a regular comment. just ignores whatever is on this line.

**note:** for compatability, this cli will also add `.cursorrules`, `.windsurfrules` and so on into the context as well, so you can plug in and immediately use your existing rules. **ALTHOUGH** it doesnt parse `@` tags the same way as `.cbcontext` ones, so if you want to include relevant files, use our config.

**note 2:** markdown extensions in vscode can do various formatting with the asterisk character, so use `\*` instead, and cbcontext will replace it with `*`.

# build locally

if you want to test this package locally, do:

```bash
# 1. install dependencies
npm install

# 2. compile TypeScript to JavaScript (creates the /dist folder)
npm run build

# 3. grant execution permissions (Linux/macOS only)
chmod +x dist/cli/index.js

# 4. link the package globally on your machine
npm link
```

# todo

- [ ] make fuzzy diffing use two separate fields instead of +++ and ---
- [ ] make better configurability
- [ ] make skeletonizing support more programming languages
- [ ] add exetrnal support in `src/index.ts`

# license

MIT
