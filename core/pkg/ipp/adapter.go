package ipp

import "io"

type Adapter interface {
	SendRequest(url string, req *Request, additionalResponseData io.Writer) (*Response, error)
	HttpUri(namespace string, object any) string
	CheckConnection() error
}
