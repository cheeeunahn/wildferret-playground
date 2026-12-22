import { createContext, useContext } from 'react';

// True while the agent is replying. Components inside a surface read it to
// hold back actions the chat could not take yet.
export const ChatBusyContext = createContext(false);
export const useChatBusy = () => useContext(ChatBusyContext);
