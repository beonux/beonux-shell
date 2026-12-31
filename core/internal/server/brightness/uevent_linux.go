package brightness

import (
	"bytes"
	"encoding/binary"
	"errors"
	"os"
	"strings"
	"syscall"
)

// udev sends what it knows of a device to this group of the kernel's netlink, once its rules have run.
const udevGroup = 2

// The message begins with "libudev" and a zero, a number that marks the format, and then the sizes: of the header,
// where the properties begin and how long they are. The properties are lines of "NAME=value", each ended by a zero.
const (
	ueventPrefix = "libudev\x00"
	ueventMagic  = 0xfeedcafe
	ueventHeader = 24
	// udev keeps a message below this size.
	ueventMost = 64 * 1024
)

var (
	errUntrustedUevent = errors.New("a message that is not from udev")
	errTruncatedUevent = errors.New("a message that is too long")
	errMalformedUevent = errors.New("a message that cannot be read")
)

// uevent is what happened to a device.
type uevent struct {
	action, subsystem, devpath string
}

// openUevents listens to udev. The kernel keeps up to `room` bytes of messages that nobody has read yet.
func openUevents(room int) (*os.File, error) {
	fd, err := syscall.Socket(syscall.AF_NETLINK, syscall.SOCK_RAW|syscall.SOCK_CLOEXEC|syscall.SOCK_NONBLOCK, syscall.NETLINK_KOBJECT_UEVENT)
	socket, refused := listenToUdev(fd, room)
	return socket, errors.Join(err, refused)
}

// listenToUdev takes the messages of udev from this socket, or closes it.
func listenToUdev(fd, room int) (*os.File, error) {
	// Without the right to a large room the kernel gives a smaller one. A burst that does not fit is noticed.
	_ = syscall.SetsockoptInt(fd, syscall.SOL_SOCKET, syscall.SO_RCVBUF, room)
	err := errors.Join(
		syscall.SetsockoptInt(fd, syscall.SOL_SOCKET, syscall.SO_PASSCRED, 1),
		syscall.Bind(fd, &syscall.SockaddrNetlink{Family: syscall.AF_NETLINK, Groups: udevGroup}),
	)
	if err != nil {
		syscall.Close(fd)
		return nil, err
	}
	return os.NewFile(uintptr(fd), "udev"), nil
}

// readUevent takes one message from the socket into `room`, without waiting for one.
func readUevent(fd int, room []byte) (uevent, error) {
	oob := make([]byte, syscall.CmsgSpace(syscall.SizeofUcred))
	n, oobn, flags, _, err := syscall.Recvmsg(fd, room, oob, syscall.MSG_DONTWAIT)
	if err != nil {
		return uevent{}, err
	}
	return trustedUevent(room[:n], oob[:oobn], flags)
}

// trustedUevent reads a message when root sent it and all of it arrived.
func trustedUevent(message, oob []byte, flags int) (uevent, error) {
	switch {
	case !isFromRoot(oob):
		return uevent{}, errUntrustedUevent
	case flags&syscall.MSG_TRUNC != 0:
		return uevent{}, errTruncatedUevent
	}
	return parseUevent(message)
}

// isFromRoot tells whether the kernel vouches for a sender that is root, as udev is.
func isFromRoot(oob []byte) bool {
	messages, err := syscall.ParseSocketControlMessage(oob)
	if err != nil || len(messages) != 1 {
		return false
	}
	sender, err := syscall.ParseUnixCredentials(&messages[0])
	return err == nil && sender.Uid == 0
}

// parseUevent reads a message of udev.
func parseUevent(message []byte) (uevent, error) {
	if len(message) < ueventHeader || !bytes.HasPrefix(message, []byte(ueventPrefix)) || binary.BigEndian.Uint32(message[8:]) != ueventMagic {
		return uevent{}, errMalformedUevent
	}
	begin, size := uint64(binary.NativeEndian.Uint32(message[16:])), uint64(binary.NativeEndian.Uint32(message[20:]))
	if begin < ueventHeader || begin+size > uint64(len(message)) {
		return uevent{}, errMalformedUevent
	}
	var event uevent
	for line := range strings.SplitSeq(string(message[begin:begin+size]), "\x00") {
		name, value, _ := strings.Cut(line, "=")
		switch name {
		case "ACTION":
			event.action = value
		case "SUBSYSTEM":
			event.subsystem = value
		case "DEVPATH":
			event.devpath = value
		}
	}
	return event, nil
}
