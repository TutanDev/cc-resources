// The session values the tutan hooks keep.

// The agents that loaded the unslop skill in this conversation, each `main`
// or a subagent's id.
export type UnsloppedAgents = string[]

declare module 'claude-code' {
  interface PluginState {
    'tutan': {
      unslopped: UnsloppedAgents
    }
  }
}
