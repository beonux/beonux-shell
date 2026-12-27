package network

import (
	"errors"
	"fmt"
	"testing"

	"github.com/godbus/dbus/v5"
	"github.com/stretchr/testify/assert"
)

func TestHybridIwdNetworkdBackend_GetCurrentState_MergesState(t *testing.T) {
	wifi, _ := NewIWDBackend()
	l3, _ := NewSystemdNetworkdBackend()
	hybrid, _ := NewHybridIwdNetworkdBackend(wifi, l3)

	wifi.state.WiFiConnected = true
	wifi.state.WiFiSSID = "TestNetwork"
	wifi.state.WiFiBSSID = "00:11:22:33:44:55"
	wifi.state.WiFiSignal = 75
	wifi.state.WiFiDevice = "wlan0"
	wifi.state.SavedWiFiNetworks = []WiFiNetwork{
		{
			SSID:        "TestNetwork",
			Saved:       true,
			Autoconnect: true,
			Connected:   true,
		},
		{
			SSID:       "AwayNetwork",
			Saved:      true,
			OutOfRange: true,
		},
	}

	l3.state.WiFiIP = "192.168.1.100"
	l3.state.EthernetConnected = false

	state, err := hybrid.GetCurrentState()
	assert.NoError(t, err)
	assert.NotNil(t, state)
	assert.Equal(t, "iwd+networkd", state.Backend)
	assert.Equal(t, "TestNetwork", state.WiFiSSID)
	assert.Equal(t, "00:11:22:33:44:55", state.WiFiBSSID)
	assert.Equal(t, uint8(75), state.WiFiSignal)
	assert.Equal(t, "192.168.1.100", state.WiFiIP)
	assert.True(t, state.WiFiConnected)
	assert.False(t, state.EthernetConnected)
	assert.Equal(t, StatusWiFi, state.NetworkStatus)
	assert.Len(t, state.SavedWiFiNetworks, 2)
	assert.Equal(t, "TestNetwork", state.SavedWiFiNetworks[0].SSID)
	assert.True(t, state.SavedWiFiNetworks[1].OutOfRange)
}

func TestHybridIwdNetworkdBackend_GetCurrentState_EthernetPriority(t *testing.T) {
	wifi, _ := NewIWDBackend()
	l3, _ := NewSystemdNetworkdBackend()
	hybrid, _ := NewHybridIwdNetworkdBackend(wifi, l3)

	wifi.state.WiFiConnected = true
	wifi.state.WiFiSSID = "TestNetwork"

	l3.state.WiFiIP = "192.168.1.100"
	l3.state.EthernetConnected = true
	l3.state.EthernetIP = "192.168.1.50"
	l3.state.EthernetDevice = "eth0"

	state, err := hybrid.GetCurrentState()
	assert.NoError(t, err)
	assert.Equal(t, StatusEthernet, state.NetworkStatus)
	assert.Equal(t, "192.168.1.50", state.EthernetIP)
	assert.Equal(t, "eth0", state.EthernetDevice)
}

func TestHybridIwdNetworkdBackend_GetCurrentState_WiFiNoIP(t *testing.T) {
	wifi, _ := NewIWDBackend()
	l3, _ := NewSystemdNetworkdBackend()
	hybrid, _ := NewHybridIwdNetworkdBackend(wifi, l3)

	wifi.state.WiFiConnected = true
	wifi.state.WiFiSSID = "TestNetwork"

	l3.state.WiFiIP = ""
	l3.state.EthernetConnected = false

	state, err := hybrid.GetCurrentState()
	assert.NoError(t, err)
	assert.Equal(t, StatusDisconnected, state.NetworkStatus)
	assert.True(t, state.WiFiConnected)
	assert.Empty(t, state.WiFiIP)
}

// A computer on a cable, with iwd running and no Wi-Fi hardware, still has a
// network to show.
func TestHybridIwdNetworkdBackend_StartsWithoutWiFiDevice(t *testing.T) {
	wifi, _ := NewIWDBackend()
	l3, _ := NewSystemdNetworkdBackend()
	hybrid, _ := NewHybridIwdNetworkdBackend(wifi, l3)

	err := wifi.applyManagedObjects(map[dbus.ObjectPath]map[string]map[string]dbus.Variant{
		"/net/connman/iwd": {},
	})
	assert.NoError(t, wifiStartError(fmt.Errorf("failed to discover iwd devices: %w", err)))

	l3.state.EthernetConnected = true
	l3.state.EthernetIP = "192.168.1.50"
	l3.state.EthernetDevice = "enp1s0"

	state, err := hybrid.GetCurrentState()
	assert.NoError(t, err)
	assert.Equal(t, StatusEthernet, state.NetworkStatus)
	assert.Equal(t, "enp1s0", state.EthernetDevice)
	assert.False(t, state.WiFiEnabled)

	// The Wi-Fi device can appear later, such as a USB adapter.
	_, changed := wifi.setDevice("/net/connman/iwd/0/1", map[string]dbus.Variant{
		"Name":    dbus.MakeVariant("wlan0"),
		"Powered": dbus.MakeVariant(true),
	})
	assert.True(t, changed)
	state, err = hybrid.GetCurrentState()
	assert.NoError(t, err)
	assert.Equal(t, "wlan0", state.WiFiDevice)
	assert.True(t, state.WiFiEnabled)
}

func TestHybridIwdNetworkdBackend_ReportsOtherWiFiErrors(t *testing.T) {
	assert.NoError(t, wifiStartError(nil))
	assert.ErrorContains(t, wifiStartError(errors.New("bus is gone")), "iwd init: bus is gone")
}
