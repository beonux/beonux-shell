package clipboard

import (
	"context"

	"github.com/duxlabs-dev/dux-go/ipc/params"
)

type privateCopy struct{}

// privately marks a copy that stays out of the history, which is a file on the
// disk: the picture of a QR code can hold the password of a network.
func privately(ctx context.Context) context.Context {
	return context.WithValue(ctx, privateCopy{}, true)
}

func asRequested(ctx context.Context, asked map[string]any) context.Context {
	if params.BoolOpt(asked, "private", false) {
		return privately(ctx)
	}
	return ctx
}

func isPrivate(ctx context.Context) bool {
	return ctx.Value(privateCopy{}) != nil
}
