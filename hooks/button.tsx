import type { ClientModule } from 'claude-code'

type Props = { label: string; isBusy: boolean }

// The clickable "Prompt Master" chip drawn beside the prompt box.
const PromptMasterButton: ClientModule<Props, { isHover: boolean }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const isHover = surface.state?.isHover ?? false

  surface.onPointer(event => {
    if (event.type === 'enter') surface.setState({ isHover: true })
    if (event.type === 'leave') surface.setState({ isHover: false })
    if (event.type === 'up' && event.button === 'left' && !props.isBusy) {
      surface.post({ action: 'rewrite' })
    }
  })

  return (
    <Box borderStyle="round" borderColor={isHover ? 'magenta' : 'gray'} paddingX={1}>
      <Text color="magenta" bold={isHover} dimColor={props.isBusy}>
        {props.label}
      </Text>
    </Box>
  )
}

export default PromptMasterButton
