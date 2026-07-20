#!/usr/bin/env bats
#
# Structural checks for the in-repo `diffbook` agent skill (skills/diffbook/).
# These assert the dispatcher + workflow files exist and the SKILL.md frontmatter
# carries the required keys. They do NOT validate diffbook facts (that is the job
# of the package test suites) — only that the skill's shape stays intact.

setup() {
  REPO_ROOT="$(cd "$(dirname "$BATS_TEST_FILENAME")/.." && pwd)"
  SKILL_DIR="$REPO_ROOT/skills/diffbook"
  WF_DIR="$SKILL_DIR/references/workflows"
  MDX_SOURCE="$REPO_ROOT/packages/diffbook-ui/src/mdx-components.ts"
}

@test "SKILL.md dispatcher exists" {
  [ -f "$SKILL_DIR/SKILL.md" ]
}

@test "all workflow files exist" {
  [ -f "$WF_DIR/init.md" ]
  [ -f "$WF_DIR/customize.md" ]
  [ -f "$WF_DIR/create-page.md" ]
  [ -f "$WF_DIR/components.md" ]
  [ -f "$WF_DIR/help.md" ]
}

@test "SKILL.md frontmatter has the four required keys" {
  # Extract the leading YAML frontmatter block (between the first two '---' lines).
  frontmatter="$(awk 'NR==1 && $0=="---"{f=1; next} f && $0=="---"{exit} f{print}' "$SKILL_DIR/SKILL.md")"
  echo "$frontmatter" | grep -qE '^name:' || { echo "missing name"; return 1; }
  echo "$frontmatter" | grep -qE '^description:' || { echo "missing description"; return 1; }
  echo "$frontmatter" | grep -qE '^license:' || { echo "missing license"; return 1; }
  echo "$frontmatter" | grep -qE '^compatibility:' || { echo "missing compatibility"; return 1; }
}

@test "SKILL.md declares the skill name 'diffbook'" {
  grep -qE '^name:[[:space:]]*diffbook[[:space:]]*$' "$SKILL_DIR/SKILL.md"
}

@test "SKILL.md workflow index references every workflow file" {
  for wf in init customize create-page components help; do
    grep -q "references/workflows/$wf.md" "$SKILL_DIR/SKILL.md" || { echo "SKILL.md does not reference $wf.md"; return 1; }
  done
}

# Drift guard: components.md claims its component list is "exactly the components
# exported from packages/diffbook-ui/src/mdx-components.ts". Assert that every
# name in the `export const mdxComponents = { ... }` object literal is mentioned
# in components.md, so a component added/removed at the source is caught here.
@test "components.md mentions every exported MDX component" {
  [ -f "$MDX_SOURCE" ] || { echo "missing $MDX_SOURCE"; return 1; }
  # Extract the object-literal body between `export const mdxComponents = {` and `}`,
  # then pull the leading identifier from each entry line.
  components="$(awk '
    /export const mdxComponents = \{/ { inblock=1; next }
    inblock && /^\}/ { exit }
    inblock { print }
  ' "$MDX_SOURCE" | grep -oE '[A-Za-z_][A-Za-z0-9_]*' )"
  [ -n "$components" ] || { echo "no components parsed from $MDX_SOURCE"; return 1; }
  for c in $components; do
    grep -q "$c" "$WF_DIR/components.md" || { echo "components.md does not mention MDX component: $c"; return 1; }
  done
}
