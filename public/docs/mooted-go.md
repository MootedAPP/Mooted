# Mooted Go

A Go client for the Mooted bot API, for Go 1.24 and newer.

> Made and looked after by [nebuff](https://github.com/nebuff), not by the Mooted team. Report problems on [GitHub](https://github.com/nebuff/mooted-go/issues).

[Mooted Go on GitHub](https://github.com/nebuff/mooted-go) covers messages, channels, members, roles, slash commands, forums, polls, webhooks and live events.

## Install

```bash
go get github.com/nebuff/mooted-go
```

## Example bot

Replies to `!ping`. Reading message text needs the [Message Content intent](https://mooted.app/docs/permissions/#intents).

```go
package main

import (
	"context"
	"log"
	"os"

	"github.com/nebuff/mooted-go"
)

func main() {
	client := mooted.New(os.Getenv("MOOTED_BOT_TOKEN"), mooted.WithUserAgent("my-bot/1.0"))

	err := client.Gateway().Run(context.Background(), func(ctx context.Context, event mooted.Event) error {
		if event.Type != mooted.EventMessageCreate {
			return nil
		}
		var msg mooted.Message
		if err := event.Decode(&msg); err != nil {
			return err
		}
		if msg.Content != "!ping" {
			return nil
		}
		_, err := client.SendMessage(ctx, msg.ChannelID, mooted.MessageOptions{
			Content:   "Pong!",
			ReplyToID: mooted.Ptr(msg.ID),
		})
		return err
	})
	if err != nil {
		log.Fatal(err)
	}
}
```

Keep your bot token in an environment variable, never in your code. The [README](https://github.com/nebuff/mooted-go#readme) has more examples.
