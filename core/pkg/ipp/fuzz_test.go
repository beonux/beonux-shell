package ipp

import (
	"bytes"
	"io"
	"testing"
)

// Any device in the network can call itself a printer. Its answer must never end the shell.
func FuzzResponseDecoder(f *testing.F) {
	answer, err := NewResponse(StatusOk, 1).Encode()
	if err != nil {
		f.Fatal(err)
	}
	f.Add(answer)
	f.Add([]byte{2, 0, 0, 0, 0, 0, 0, 1, 1, 0x21, 0xff, 0xff})
	f.Fuzz(func(t *testing.T, data []byte) {
		response, err := NewResponseDecoder(bytes.NewReader(data)).Decode(io.Discard)
		if err == nil && response == nil {
			t.Fatal("neither an answer nor an error")
		}
	})
}
