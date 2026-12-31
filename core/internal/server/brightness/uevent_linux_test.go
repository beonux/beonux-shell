package brightness

import (
	"encoding/binary"
	"errors"
	"syscall"
	"testing"
)

// ueventMessage builds a message as udev sends it, with a header of 40 bytes.
func ueventMessage(properties string) []byte {
	message := make([]byte, 40, 40+len(properties))
	copy(message, ueventPrefix)
	binary.BigEndian.PutUint32(message[8:], ueventMagic)
	binary.NativeEndian.PutUint32(message[12:], 40)
	binary.NativeEndian.PutUint32(message[16:], 40)
	binary.NativeEndian.PutUint32(message[20:], uint32(len(properties)))
	return append(message, properties...)
}

const backlightChange = "ACTION=change\x00DEVPATH=/devices/a=b/intel_backlight\x00SUBSYSTEM=backlight\x00SEQNUM=7\x00"

func TestAMessageOfUdevIsRead(t *testing.T) {
	event, err := parseUevent(ueventMessage(backlightChange))
	want := uevent{action: "change", subsystem: "backlight", devpath: "/devices/a=b/intel_backlight"}
	if err != nil || event != want {
		t.Fatalf("got %+v, %v", event, err)
	}
	if event, err = parseUevent(ueventMessage("")); err != nil || event != (uevent{}) {
		t.Fatalf("a message without properties: got %+v, %v", event, err)
	}
}

func TestABrokenMessageOfUdevIsRefused(t *testing.T) {
	broken := map[string]func([]byte) []byte{
		"nothing":                   func([]byte) []byte { return nil },
		"half a header":             func(m []byte) []byte { return m[:20] },
		"of the kernel":             func(m []byte) []byte { return append([]byte("change@/devices/x\x00ACTION=change"), m...) },
		"another format":            func(m []byte) []byte { m[8] = 0; return m },
		"properties in the header":  func(m []byte) []byte { binary.NativeEndian.PutUint32(m[16:], 8); return m },
		"properties behind the end": func(m []byte) []byte { binary.NativeEndian.PutUint32(m[16:], 4_000_000_000); return m },
		"more than there is":        func(m []byte) []byte { binary.NativeEndian.PutUint32(m[20:], 4_294_967_295); return m },
	}
	for name, breakIt := range broken {
		if _, err := parseUevent(breakIt(ueventMessage(backlightChange))); !errors.Is(err, errMalformedUevent) {
			t.Errorf("%s: got %v", name, err)
		}
	}
}

func TestOnlyRootSpeaksForUdev(t *testing.T) {
	for uid, trusted := range map[uint32]bool{0: true, 1000: false} {
		oob := syscall.UnixCredentials(&syscall.Ucred{Pid: 1, Uid: uid})
		if isFromRoot(oob) != trusted {
			t.Errorf("uid %d: trusted %v", uid, !trusted)
		}
	}
	if isFromRoot(nil) || isFromRoot([]byte{1, 2, 3}) || isFromRoot(syscall.UnixRights(0)) {
		t.Error("a message without a sender is trusted")
	}
}

func TestAWholeMessageOfRootIsReadAndNoOther(t *testing.T) {
	root, person := syscall.UnixCredentials(&syscall.Ucred{Pid: 1}), syscall.UnixCredentials(&syscall.Ucred{Pid: 1, Uid: 1000})
	message := ueventMessage(backlightChange)
	for _, tt := range []struct {
		sender []byte
		flags  int
		want   error
	}{{root, 0, nil}, {root, syscall.MSG_TRUNC, errTruncatedUevent}, {person, 0, errUntrustedUevent}, {person, syscall.MSG_TRUNC, errUntrustedUevent}} {
		event, err := trustedUevent(message, tt.sender, tt.flags)
		if !errors.Is(err, tt.want) || (event.action == "change") != (tt.want == nil) {
			t.Errorf("flags %d: got %+v, %v, want %v", tt.flags, event, err, tt.want)
		}
	}
}

func TestWhatIsNoSocketHearsNothingOfUdev(t *testing.T) {
	var pipe [2]int
	if err := syscall.Pipe(pipe[:]); err != nil {
		t.Fatal(err)
	}
	defer syscall.Close(pipe[1])
	if socket, err := listenToUdev(pipe[0], udevRecvBufSize); socket != nil || !errors.Is(err, syscall.ENOTSOCK) {
		t.Errorf("got %v, %v", socket, err)
	}
	if err := syscall.Close(pipe[0]); !errors.Is(err, syscall.EBADF) {
		t.Errorf("it was left open: %v", err)
	}
}

func TestTheSocketOfUdevOpensAndHoldsNothing(t *testing.T) {
	socket, err := openUevents(udevRecvBufSize)
	if err != nil {
		t.Fatal(err)
	}
	defer socket.Close()
	raw, err := socket.SyscallConn()
	if err != nil {
		t.Fatal(err)
	}
	if err := raw.Control(func(fd uintptr) { _, err = readUevent(int(fd), make([]byte, ueventMost)) }); err != nil {
		t.Fatal(err)
	}
	if !errors.Is(err, syscall.EAGAIN) {
		t.Errorf("an empty socket: got %v", err)
	}
}

func FuzzParseUevent(f *testing.F) {
	f.Add(ueventMessage(backlightChange))
	f.Add([]byte(ueventPrefix))
	f.Fuzz(func(t *testing.T, message []byte) {
		if event, err := parseUevent(message); err != nil && event != (uevent{}) {
			t.Errorf("a refused message says %+v", event)
		}
	})
}
