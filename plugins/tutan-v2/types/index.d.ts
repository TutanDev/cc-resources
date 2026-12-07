// The session values the tutan-v2 hooks keep.

// The agents that loaded the unslop skill in this conversation, each `main`
// or a subagent's id.
export type UnsloppedAgents = string[]

declare module 'claude-code' {
  interface PluginState {
    'tutan-v2': {
      unslopped: UnsloppedAgents
    }
  }
}
