package ipp

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"strconv"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestAPasswordNeverGoesToAnUntrustedServer(t *testing.T) {
	asked := 0
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		asked++
		answer, err := NewResponse(StatusOk, 1).Encode()
		require.NoError(t, err)
		_, _ = w.Write(answer)
	}))
	defer server.Close()
	address, err := url.Parse(server.URL)
	require.NoError(t, err)
	port, err := strconv.Atoi(address.Port())
	require.NoError(t, err)

	ask := func(username, password string) error {
		adapter := NewHttpAdapter(address.Hostname(), port, username, password, true)
		_, err := adapter.SendRequest(server.URL, NewRequest(OperationGetPrinterAttributes, 1), nil)
		return err
	}

	assert.NoError(t, ask("", ""), "a printer with a certificate of its own answers")
	assert.ErrorContains(t, ask("ada", "secret"), "certificate")
	assert.Equal(t, 1, asked, "the password was sent")
}
